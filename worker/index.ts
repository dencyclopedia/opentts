// API Worker stub (votes and run reports arrive in step 11).
export default {
  async fetch(): Promise<Response> {
    return new Response(JSON.stringify({ error: "not_implemented" }), {
      status: 501,
      headers: { "content-type": "application/json" },
    });
  },
};
