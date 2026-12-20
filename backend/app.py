
import os
import json
import uuid
import logging
import re

from datetime import datetime, timezone
from decimal import Decimal

import boto3
from botocore.exceptions import ClientError


# =========================================
# INITIALIZATION
# =========================================

logger = logging.getLogger()
logger.setLevel(logging.INFO)

dynamodb = boto3.resource("dynamodb")


# =========================================
# COMMON HELPERS
# =========================================

def now():
    return datetime.now(timezone.utc).isoformat()


def json_default(value):
    if isinstance(value, Decimal):
        return int(value) if value % 1 == 0 else float(value)

    raise TypeError(f"Cannot serialize {type(value).__name__}")


def response(status_code, data=None):
    headers = {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS"
    }

    return {
        "statusCode": status_code,
        "headers": headers,
        "body": "" if status_code == 204 else json.dumps(
            data or {},
            default=json_default
        )
    }


def guard(operation):
    try:
        return operation()

    except ValueError as error:
        return response(400, {"error": str(error)})

    except ClientError as error:
        code = error.response.get("Error", {}).get("Code")

        if code == "ConditionalCheckFailedException":
            return response(
                409,
                {"error": "This record has already been claimed or changed."}
            )

        logger.exception("AWS database operation failed")
        return response(500, {"error": "Database operation failed."})

    except Exception:
        logger.exception("Unexpected backend error")
        return response(500, {"error": "Internal server error."})


def get_method(event):
    return (
        event.get("requestContext", {})
        .get("http", {})
        .get("method")
        or event.get("httpMethod", "GET")
    ).upper()


def get_path(event):
    return (
        event.get("rawPath")
        or event.get("path")
        or "/"
    ).rstrip("/") or "/"


def get_body(event):
    raw_body = event.get("body")

    if not raw_body:
        return {}

    if isinstance(raw_body, dict):
        return raw_body

    try:
        data = json.loads(raw_body)
    except json.JSONDecodeError:
        raise ValueError("Request body must contain valid JSON.")

    if not isinstance(data, dict):
        raise ValueError("Request body must be a JSON object.")

    return data


def get_table(environment_variable):
    table_name = os.environ.get(environment_variable)

    if not table_name:
        raise RuntimeError(
            f"Missing environment variable: {environment_variable}"
        )

    return dynamodb.Table(table_name)


def clean_payload(data):
    """Keep simple form fields and convert decimal values for DynamoDB."""

    if not isinstance(data, dict):
        raise ValueError("Invalid form data.")

    cleaned = {}

    blocked_fields = {
        "password",
        "secret",
        "token",
        "authorization"
    }

    for key, value in list(data.items())[:40]:

        if not isinstance(key, str):
            continue

        if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]{0,39}", key):
            continue

        if key.lower() in blocked_fields:
            continue

        if isinstance(value, bool):
            cleaned[key] = value

        elif isinstance(value, str):
            cleaned[key] = value.strip()[:2000]

        elif isinstance(value, int):
            cleaned[key] = value

        elif isinstance(value, float):
            cleaned[key] = Decimal(str(value))

        elif (
            isinstance(value, list)
            and len(value) <= 20
            and all(isinstance(item, str) for item in value)
        ):
            cleaned[key] = [
                item.strip()[:100] for item in value
            ]

    return cleaned


def get_integer(value, field_name, allow_zero=True):
    if isinstance(value, bool) or value is None:
        raise ValueError(f"{field_name} must be a whole number.")

    if isinstance(value, int):
        number = value

    elif isinstance(value, float) and value.is_integer():
        number = int(value)

    elif isinstance(value, str) and value.strip().isdigit():
        number = int(value.strip())

    else:
        raise ValueError(f"{field_name} must be a whole number.")

    if number < 0 or (not allow_zero and number == 0):
        raise ValueError(f"Invalid value for {field_name}.")

    return number


def get_record_id(event):
    path_parameters = event.get("pathParameters") or {}

    if path_parameters.get("id"):
        return path_parameters["id"]

    parts = get_path(event).strip("/").split("/")

    if len(parts) >= 2:
        return parts[1]

    raise ValueError("Record ID is required.")


def paginate_scan(table):
    """Retrieve all records, including records beyond one scan page."""

    items = []
    scan_args = {}

    while True:
        result = table.scan(**scan_args)
        items.extend(result.get("Items", []))

        last_key = result.get("LastEvaluatedKey")

        if not last_key:
            break

        scan_args["ExclusiveStartKey"] = last_key

    return items


# =========================================
# COMMON FORM SUBMISSION
# =========================================

def save_form(event, table_variable, record_status):

    if get_method(event) == "OPTIONS":
        return response(204)

    if get_method(event) != "POST":
        return response(405, {"error": "Method not allowed."})

    data = clean_payload(get_body(event))

    if not any(
        value not in ("", None, [])
        for value in data.values()
    ):
        raise ValueError("Please provide form information.")

    item = {
        **data,
        "id": str(uuid.uuid4()),
        "createdAt": now(),
        "status": record_status
    }

    table = get_table(table_variable)

    table.put_item(
        Item=item,
        ConditionExpression="attribute_not_exists(id)"
    )

    return response(201, {
        "message": "Registration submitted successfully.",
        "record": item
    })


# =========================================
# LAMBDA 1 - DONATIONS
# =========================================

def donations_handler(event, context):

    return guard(
        lambda: save_form(
            event,
            "TABLE_NAME",
            "Received"
        )
    )


# =========================================
# LAMBDA 2 - HELP REQUESTS
# =========================================

def help_requests_handler(event, context):

    return guard(
        lambda: save_form(
            event,
            "TABLE_NAME",
            "Open"
        )
    )


# =========================================
# LAMBDA 3 - VOLUNTEERS
# =========================================

def volunteers_handler(event, context):

    return guard(
        lambda: save_form(
            event,
            "TABLE_NAME",
            "Registered"
        )
    )


# =========================================
# LAMBDA 4 - SHELTERS
# =========================================

def public_shelter(item):
    """Remove organizer contact details from public listings."""

    result = dict(item)
    result.pop("contact", None)
    result.pop("organizer", None)

    return result


def list_shelters(table):
    return [
        public_shelter(item)
        for item in paginate_scan(table)
    ]


def create_shelter(event, table):

    data = get_body(event)

    name = data.get("name") or data.get("shelterName")
    location = data.get("location") or data.get("city")
    address = data.get("address") or location

    if not isinstance(name, str) or not name.strip():
        raise ValueError("Shelter name is required.")

    if not isinstance(location, str) or not location.strip():
        raise ValueError("Shelter location is required.")

    capacity = get_integer(
        data.get("capacity"),
        "Capacity",
        allow_zero=False
    )

    available_value = (
        data["available"]
        if "available" in data
        else data.get("availableBeds")
    )

    available = get_integer(
        available_value,
        "Available beds"
    )

    if available > capacity:
        raise ValueError("Available beds cannot exceed total capacity.")

    facilities = data.get("facilities", [])

    if (
        not isinstance(facilities, list)
        or len(facilities) > 20
        or not all(isinstance(item, str) for item in facilities)
    ):
        raise ValueError("Please provide a valid facilities list.")

    status = (
        "Currently Full"
        if available == 0
        else data.get("availability", "Available")
    )

    if status not in (
        "Available",
        "Limited Availability",
        "Currently Full",
        "Temporarily Closed"
    ):
        raise ValueError("Invalid shelter availability status.")

    item = {
        "id": str(uuid.uuid4()),
        "name": name.strip()[:150],
        "location": location.strip()[:150],
        "address": str(address)[:300],
        "capacity": capacity,
        "available": available,
        "facilities": facilities,
        "contact": str(
            data.get("contact") or data.get("phone") or ""
        )[:30],
        "organizer": str(data.get("organizer") or "")[:100],
        "availability": status,
        "createdAt": now()
    }

    table.put_item(
        Item=item,
        ConditionExpression="attribute_not_exists(id)"
    )

    return response(201, {
        "message": "Shelter registered successfully.",
        "shelter": public_shelter(item)
    })


def update_shelter_availability(event, table):

    shelter_id = get_record_id(event)
    data = get_body(event)

    available_value = (
        data["available"]
        if "available" in data
        else data.get("availableBeds")
    )

    available = get_integer(
        available_value,
        "Available beds"
    )

    existing = table.get_item(
        Key={"id": shelter_id}
    ).get("Item")

    if not existing:
        return response(404, {"error": "Shelter not found."})

    capacity = int(existing["capacity"])

    if available > capacity:
        raise ValueError("Available beds cannot exceed total capacity.")

    status = (
        "Currently Full"
        if available == 0
        else "Available"
    )

    result = table.update_item(
        Key={"id": shelter_id},
        UpdateExpression=(
            "SET #available = :available, "
            "#status = :status, "
            "updatedAt = :updated"
        ),
        ConditionExpression=(
            "attribute_exists(id) AND capacity >= :available"
        ),
        ExpressionAttributeNames={
            "#available": "available",
            "#status": "availability"
        },
        ExpressionAttributeValues={
            ":available": available,
            ":status": status,
            ":updated": now()
        },
        ReturnValues="ALL_NEW"
    )

    return response(200, {
        "message": "Shelter availability updated.",
        "shelter": public_shelter(result["Attributes"])
    })


def shelters_handler(event, context):

    def operation():

        method = get_method(event)
        path = get_path(event)
        table = get_table("TABLE_NAME")

        if method == "OPTIONS":
            return response(204)

        if path == "/shelters":

            if method == "GET":
                return response(200, {
                    "shelters": list_shelters(table)
                })

            if method == "POST":
                return create_shelter(event, table)

        if (
            path.startswith("/shelters/")
            and path.endswith("/availability")
            and method == "PATCH"
        ):
            return update_shelter_availability(event, table)

        return response(405, {
            "error": "Unsupported shelter operation."
        })

    return guard(operation)


# =========================================
# LAMBDA 5 - DELIVERY TASKS
# =========================================

def create_delivery(event, deliveries_table):

    data = get_body(event)
    donation_id = data.get("donationId")

    if not isinstance(donation_id, str) or not donation_id.strip():
        raise ValueError("A donation ID is required.")

    donations_table = get_table("DONATIONS_TABLE")

    donation = donations_table.get_item(
        Key={"id": donation_id}
    ).get("Item")

    if not donation:
        return response(404, {"error": "Donation not found."})

    item = {
        "id": str(uuid.uuid4()),
        "donationId": donation_id,
        "status": "Available",
        "createdAt": now()
    }

    deliveries_table.put_item(
        Item=item,
        ConditionExpression="attribute_not_exists(id)"
    )

    return response(201, {
        "message": "Delivery task created.",
        "delivery": item
    })


def list_deliveries(table):

    items = paginate_scan(table)

    public_items = []

    for item in items:
        public_item = dict(item)
        public_item.pop("claimedBy", None)
        public_items.append(public_item)

    return public_items


def claim_delivery(event, table):

    delivery_id = get_record_id(event)
    data = get_body(event)

    volunteer_id = data.get("volunteerId")

    if not isinstance(volunteer_id, str) or not volunteer_id.strip():
        raise ValueError("A volunteer ID is required.")

    result = table.update_item(
        Key={"id": delivery_id},
        UpdateExpression=(
            "SET claimedBy = :volunteer, "
            "claimedAt = :claimed_at, "
            "#status = :claimed"
        ),
        ConditionExpression=(
            "attribute_exists(id) "
            "AND attribute_not_exists(claimedBy) "
            "AND #status = :available"
        ),
        ExpressionAttributeNames={
            "#status": "status"
        },
        ExpressionAttributeValues={
            ":volunteer": volunteer_id.strip(),
            ":claimed_at": now(),
            ":available": "Available",
            ":claimed": "Claimed"
        },
        ReturnValues="ALL_NEW"
    )

    item = dict(result["Attributes"])
    item.pop("claimedBy", None)

    return response(200, {
        "message": "Delivery successfully claimed.",
        "delivery": item
    })


def update_delivery_status(event, table):

    delivery_id = get_record_id(event)
    data = get_body(event)

    volunteer_id = data.get("volunteerId")
    new_status = data.get("status")

    if not isinstance(volunteer_id, str) or not volunteer_id.strip():
        raise ValueError("A volunteer ID is required.")

    if new_status not in ("Picked Up", "Delivered"):
        raise ValueError("Status must be Picked Up or Delivered.")

    expected_status = (
        "Claimed"
        if new_status == "Picked Up"
        else "Picked Up"
    )

    result = table.update_item(
        Key={"id": delivery_id},
        UpdateExpression=(
            "SET #status = :status, "
            "updatedAt = :updated"
        ),
        ConditionExpression=(
            "attribute_exists(id) "
            "AND claimedBy = :volunteer "
            "AND #status = :expected"
        ),
        ExpressionAttributeNames={
            "#status": "status"
        },
        ExpressionAttributeValues={
            ":status": new_status,
            ":updated": now(),
            ":volunteer": volunteer_id.strip(),
            ":expected": expected_status
        },
        ReturnValues="ALL_NEW"
    )

    item = dict(result["Attributes"])
    item.pop("claimedBy", None)

    return response(200, {
        "message": "Delivery status updated.",
        "delivery": item
    })


def deliveries_handler(event, context):

    def operation():

        method = get_method(event)
        path = get_path(event)

        deliveries_table = get_table("TABLE_NAME")

        if method == "OPTIONS":
            return response(204)

        if path == "/deliveries":

            if method == "GET":
                return response(200, {
                    "deliveries": list_deliveries(deliveries_table)
                })

            if method == "POST":
                return create_delivery(event, deliveries_table)

        if path.endswith("/claim") and method == "PATCH":
            return claim_delivery(event, deliveries_table)

        if path.endswith("/status") and method == "PATCH":
            return update_delivery_status(event, deliveries_table)

        return response(405, {
            "error": "Unsupported delivery operation."
        })

    return guard(operation)
