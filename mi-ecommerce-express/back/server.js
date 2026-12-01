import app from "./app.js";
// Node inicia el servidor HTTP de Express.
app.listen(process.env.PORT||3000,()=>console.log("API Express iniciada"));
