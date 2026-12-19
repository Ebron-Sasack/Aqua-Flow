import app from "./app";

const port = Number(process.env.PORT ?? 3000);
app.listen(port, "0.0.0.0", () => {
  console.info(`Aqua Flow REST API listening on port ${port}`);
});
