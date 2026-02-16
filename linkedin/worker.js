// Cloudflare Worker - API Proxy for Warm Intro Generator
// Deploy to Cloudflare Workers with your ANTHROPIC_API_KEY as an environment variable

export default {
  async fetch(request, env) {
    // TODO(security): Do not keep this endpoint open in production.
    // Add origin allowlist + client auth token/signature + rate limiting per IP/user.
    // Handle CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    try {
      const { targetName, targetTitle, targetCompany, targetSummary, connectorName, userName, userBio, userGoal } = await request.json();

      const prompt = `You are an expert at writing warm introduction emails. Generate two emails for a double opt-in warm intro.

CONTEXT:
- Requester: ${userName}
- Requester bio: ${userBio}
- Requester's goal for this intro: ${userGoal}
- Target person: ${targetName}, ${targetTitle} at ${targetCompany}
- Target's profile summary: ${targetSummary || "Not available"}
- Mutual connection (connector): ${connectorName}

Generate exactly two emails in JSON format:

EMAIL 1 - "Connector Email": Written FROM the requester TO the connector (${connectorName}). Asking if they'd be willing to make an intro to ${targetName}. Keep it casual, respectful of their time. Include a forwardable blurb below the ask. Max 6 sentences for the ask portion.

EMAIL 2 - "Forwardable Intro": The blurb the connector can forward directly to ${targetName}. Written as if ${connectorName} is introducing ${userName}. Should be short, specific about why the intro makes sense, and make it easy for ${targetName} to say yes to a quick chat. Max 4 sentences.

Respond ONLY with valid JSON in this exact format:
{
  "connectorSubject": "subject line for email to connector",
  "connectorBody": "email body to connector",
  "forwardableSubject": "subject line for the forwardable intro",
  "forwardableBody": "forwardable intro body"
}`;

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1024,
          messages: [{ role: "user", content: prompt }],
        }),
      });

      // TODO(reliability): Check response.ok and normalize Anthropic errors before parsing JSON.
      const data = await response.json();

      if (data.error) {
        return new Response(JSON.stringify({ error: data.error.message }), {
          status: 500,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }

      // TODO(reliability): Guard against missing/changed Anthropic response shape.
      const text = data.content[0].text;

      // TODO(reliability): Replace regex extraction with strict schema validation or tool/JSON mode output.
      // Extract JSON from response (handle potential markdown wrapping)
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return new Response(JSON.stringify({ error: "Failed to parse AI response" }), {
          status: 500,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }

      const emails = JSON.parse(jsonMatch[0]);

      return new Response(JSON.stringify(emails), {
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }
  },
};
