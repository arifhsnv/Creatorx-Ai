// worker/index.ts
import { senderLoop } from "./emailSender";
import { journeyEvaluator } from "./journeyEvaluator";

console.log("Worker started (Demo Mode loops)...");

setInterval(senderLoop, 5000);        // hər 5 saniyə
setInterval(journeyEvaluator, 10000); // hər 10 saniyə
