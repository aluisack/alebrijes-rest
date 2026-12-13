
import { Webhook } from "standardwebhooks";

async function main() {
  const secret = "whsec_dGVzdC1zZWNyZXQtbG9jYWw=";
  const body = JSON.stringify({
    type: "payment_link.status_updated",
    paymentLinkId: "test-link-local",
    status: "PAID",
    remainingAmount: 0,
    clientReferenceId: "test-apartado-local",
    transactions: [],
  });

  const webhook = new Webhook(secret);
  const webhookId = "test-webhook-local-001";
  const timestamp = new Date();

  const signature = webhook.sign(webhookId, timestamp, body);

  const response = await fetch(
    "http://localhost:3000/api/webhooks/pey",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "webhook-id": webhookId,
        "webhook-timestamp": String(
          Math.floor(timestamp.getTime() / 1000)
        ),
        "webhook-signature": signature,
      },
      body,
    }
  );

  console.log("HTTP:", response.status);
  console.log("Respuesta:", await response.text());
}

main().catch((error) => {
  console.error("Error en la prueba:", error);
  process.exitCode = 1;
});
