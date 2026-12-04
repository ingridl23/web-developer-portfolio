import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { NextResponse } from "next/server";
import { Resend } from "resend";


const LIMITS = { name: 100, email: 254, messageMin: 10, messageMax: 5000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ------------------------------------------------------------------------ */
/* Límite de envíos por IP.                                                   */
/* Es en memoria: en Vercel cada instancia tiene su propio contador, así que  */
/* frena el abuso básico pero no es exacto. Para algo estricto usar Upstash.  */
/* ------------------------------------------------------------------------ */
const WINDOW_MS = 10 * 60 * 1000; // 10 minutos
const MAX_PER_WINDOW = 3;
const hits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  // Limpieza simple para que el Map no crezca sin límite
  if (hits.size > 5000) {
    for (const [key, times] of hits) {
      if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(key);
    }
  }
  return false;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return badRequest("Solicitud inválida");
  }

  const { name, email, message, website } = (body ?? {}) as Record<string, unknown>;

  // Honeypot: campo oculto que una persona nunca completa.
  // Respondemos OK para que el bot no se entere de que fue descartado.
  if (typeof website === "string" && website.trim() !== "") {
    return NextResponse.json({ success: true });
  }

  if (typeof name !== "string" || typeof email !== "string" || typeof message !== "string") {
    return badRequest("Completá todos los campos");
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  const cleanMessage = message.trim();

  if (!cleanName || cleanName.length > LIMITS.name) {
    return badRequest("El nombre es inválido");
  }
  if (cleanEmail.length > LIMITS.email || !EMAIL_RE.test(cleanEmail)) {
    return badRequest("El email es inválido");
  }
  if (cleanMessage.length < LIMITS.messageMin || cleanMessage.length > LIMITS.messageMax) {
    return badRequest(
      `El mensaje debe tener entre ${LIMITS.messageMin} y ${LIMITS.messageMax} caracteres`
    );
  }

  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Enviaste varios mensajes seguidos. Probá de nuevo en unos minutos." },
      { status: 429 }
    );
  }

  const to = process.env.CONTACT_TO_EMAIL;
  const resendKey = process.env.RESEND_API_KEY;
  if (!to || !resendKey) {
    console.error("Faltan las variables de entorno CONTACT_TO_EMAIL o RESEND_API_KEY");
    return NextResponse.json({ error: "Error enviando el mensaje" }, { status: 500 });
  }
  // Se crea acá (y no al cargar el módulo) para que una clave faltante no rompa el build
  const resend = new Resend(resendKey);

  try {
    // 1. Guardar el mensaje (con la service role key, desde el servidor)
    const { error: dbError } = await getSupabaseAdmin()
      .from("contacts")
      .insert([{ name: cleanName, email: cleanEmail, message: cleanMessage }]);

    if (dbError) {
      console.error("CONTACT DB ERROR:", dbError);
      return NextResponse.json({ error: "Error enviando el mensaje" }, { status: 500 });
    }

    // 2. Avisar por email (todo el texto del usuario va escapado)
    const { error: mailError } = await resend.emails.send({
      from: "Web Portfolio <onboarding@resend.dev>",
      to,
      replyTo: cleanEmail,
      subject: `Nuevo mensaje de ${cleanName.replace(/[\r\n]+/g, " ").slice(0, 80)}`,
      html: `
        <h2>Alguien se contactó por tu portafolio web</h2>
        <p><strong>Nombre:</strong> ${escapeHtml(cleanName)}</p>
        <p><strong>Email:</strong> ${escapeHtml(cleanEmail)}</p>
        <p><strong>Mensaje:</strong></p>
        <p style="white-space: pre-wrap">${escapeHtml(cleanMessage)}</p>
      `,
      text: `Nombre: ${cleanName}\nEmail: ${cleanEmail}\n\n${cleanMessage}`,
    });

    if (mailError) {
      // El mensaje ya quedó guardado en la tabla, así que no se pierde.
      console.error("RESEND ERROR:", mailError);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("CONTACT ERROR:", error);
    return NextResponse.json({ error: "Error enviando el mensaje" }, { status: 500 });
  }
}
