import { renderToString } from "react-dom/server";
import { App } from "./App.js";

console.log(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Reading List</title>
  <link rel="stylesheet" href="client.css">
  <link rel="stylesheet" href="reading.css">
</head>
<body>
  <div id="root">${renderToString(<App />)}</div>
  <script src="client.js"></script>
</body>
</html>`);
