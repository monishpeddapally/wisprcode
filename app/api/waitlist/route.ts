export async function POST() {
  return Response.json(
    { ok: false, error: "The waitlist is retired. Wispr Code is a portfolio project. Visit /install for the desktop demo." },
    { status: 410 },
  );
}
