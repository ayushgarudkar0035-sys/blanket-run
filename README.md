# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
## System Architecture

BlanketRun uses a serverless AWS backend built with API Gateway,
AWS Lambda and DynamoDB.


flowchart TD
    U["User / Browser"] --> F["React + Vite Frontend"]
    F --> A["AWS Amplify Hosting"]
    F --> API["Amazon API Gateway<br/>HTTP API"]

    API -->|POST /donations| L1["Donations Lambda"]
    API -->|POST /help-requests| L2["Help Requests Lambda"]
    API -->|POST /volunteers| L3["Volunteers Lambda"]
    API -->|GET /shelters<br/>POST /shelters<br/>PATCH availability| L4["Shelters Lambda"]
    API -->|GET /deliveries<br/>POST /deliveries<br/>PATCH claim / status| L5["Deliveries Lambda"]

    L1 --> D1[("Donations DynamoDB")]
    L2 --> D2[("Help Requests DynamoDB")]
    L3 --> D3[("Volunteers DynamoDB")]
    L4 --> D4[("Shelters DynamoDB")]
    L5 --> D5[("Deliveries DynamoDB")]
    L5 -. "Read donation details" .-> D1

    D1 -. "Donation ID used to create delivery task" .-> L5

## 📸 Application Screenshots

### 1. Homepage
![BlanketRun Homepage](docs/screenshots/01-homepage.png)

### 2. Blanket Donation
![Donation](docs/screenshots/02-donation.png)

### 3. Help Request
![Help Request](docs/screenshots/03-help-request.png)

### 4. Shelter Search
![Shelters](docs/screenshots/04-shelters.png)

### 5. Volunteer Dashboard
![Volunteer Dashboard](docs/screenshots/05-volunteer-dashboard.png)

### 6. Delivery Completion
![Delivery Completed](docs/screenshots/06-delivery-completed.png)