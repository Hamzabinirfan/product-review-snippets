// app/routes/api/reviews.ts
import { json } from "@remix-run/node";
import { authenticate } from "~/shopify.server";

export const loader = async ({ request }: any) => {
  const url = new URL(request.url);
  const productId = url.searchParams.get("productId");

  if (!productId) {
    return json({ error: "Missing productId" }, { status: 400 });
  }

  const session = await authenticate(request);

  const apiUrl = `https://${session.shop}/admin/api/2025-07/graphql.json`;

  const query = `
    query getProductMetafield($id: ID!) {
      product(id: $id) {
        metafields(first: 5, namespace: "custom") {
          edges {
            node {
              key
              value
            }
          }
        }
      }
    }
  `;

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": session.accessToken,
    },
    body: JSON.stringify({ query, variables: { id: productId } }),
  });

  const data = await response.json();

  const metafield = data.data.product.metafields.edges.find(
    (m: any) => m.node.key === "reviewSnippet"
  );

  
  const reviewSnippet = metafield?.node.value || "";

  return json({ reviewSnippet });
};
