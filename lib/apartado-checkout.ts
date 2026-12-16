
import { createHmac, timingSafeEqual } from "node:crypto";

const EXPIRATION_SECONDS = 30 * 60;

type CheckoutPayload = {
  id: string;
  exp: number;
};

function getSecret(): string {
  const secret = process.env.APARTADO_CHECKOUT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("APARTADO_CHECKOUT_SECRET no configurada.");
  }

  return secret;
}

export function createCheckoutToken(apartadoId: string): string {
  const payload: CheckoutPayload = {
    id: apartadoId,
    exp: Math.floor(Date.now() / 1000) + EXPIRATION_SECONDS,
  };

  const encoded = Buffer.from(JSON.stringify(payload)).toString(
    "base64url"
  );

  const signature = createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");

  return `${encoded}.${signature}`;
}

export function verifyCheckoutToken(
  token: string,
  apartadoId: string
): boolean {
  try {
    const parts = token.split(".");

    if (parts.length !== 2) return false;

    const [encoded, receivedSignature] = parts;

    const expectedSignature = createHmac("sha256", getSecret())
      .update(encoded)
      .digest();

    const receivedBuffer = Buffer.from(
      receivedSignature,
      "base64url"
    );

    if (
      receivedBuffer.length !== expectedSignature.length ||
      !timingSafeEqual(receivedBuffer, expectedSignature)
    ) {
      return false;
    }

    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as CheckoutPayload;

    return (
      payload.id === apartadoId &&
      typeof payload.exp === "number" &&
      payload.exp > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}
