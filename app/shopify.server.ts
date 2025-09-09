import "@shopify/shopify-app-remix/adapters/node";
import {
  ApiVersion,
  AppDistribution,
  shopifyApp,
} from "@shopify/shopify-app-remix/server";
import { PrismaSessionStorage } from "@shopify/shopify-app-session-storage-prisma";
import prisma from "./db.server";
import fetch from "node-fetch"; // Node.js fetch for server-side API calls

const shopify = shopifyApp({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET || "",
  apiVersion: ApiVersion.January25,
  scopes: process.env.SCOPES?.split(","),
  appUrl: process.env.SHOPIFY_APP_URL || "",
  authPathPrefix: "/auth",
  sessionStorage: new PrismaSessionStorage(prisma),
  distribution: AppDistribution.AppStore,
  future: {
    unstable_newEmbeddedAuthStrategy: true,
    removeRest: true,
  },
  ...(process.env.SHOP_CUSTOM_DOMAIN
    ? { customShopDomains: [process.env.SHOP_CUSTOM_DOMAIN] }
    : {}),
});

export default shopify;
export const apiVersion = ApiVersion.January25;
export const addDocumentResponseHeaders = shopify.addDocumentResponseHeaders;
export const authenticate = shopify.authenticate;
export const unauthenticated = shopify.unauthenticated;
export const login = shopify.login;
export const registerWebhooks = shopify.registerWebhooks;
export const sessionStorage = shopify.sessionStorage;

/* -------------------- Custom Shopify API Helpers -------------------- */

export async function getProducts(session: any) {
  const url = `https://${session.shop}/admin/api/${apiVersion}/graphql.json`;

  const query = `
    query getProducts($first: Int!, $after: String) {
      products(first: $first, after: $after) {
        edges {
          cursor
          node {
            id
            title
            images(first: 1) {
              edges {
                node {
                  src
                }
              }
            }
            variants(first: 1) {
              edges {
                node {
                  id
                  price
                }
              }
            }
            metafields(namespace: "custom", first: 5) {
              edges {
                node {
                  id
                  key
                  value
                }
              }
            }
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  `;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": session.accessToken,
    },
    body: JSON.stringify({ query, variables: { first: 10, after: null } }),
  });

  const data = await response.json();
  return data.data.products.edges.map((edge: any) => {
    const product = edge.node;
    return {
      id: product.id,
      title: product.title,
      image: product.images.edges[0]?.node.src || "",
      variantId: product.variants.edges[0]?.node.id,
      price: product.variants.edges[0]?.node.price,
      reviewSnippet:
        product.metafields.edges.find((m: any) => m.node.key === "reviewSnippet")
          ?.node.value || "",
    };
  });
}

export async function updateProduct(session: any, productId: string, variantId: string, price: string, reviewSnippet: string) {
  const url = `https://${session.shop}/admin/api/${apiVersion}/graphql.json`;

  // 1️⃣ Update price
  const priceMutation = `
    mutation updateProductVariant($id: ID!, $price: Decimal!) {
      productVariantUpdate(input: {id: $id, price: $price}) {
        productVariant {
          id
          price
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": session.accessToken,
    },
    body: JSON.stringify({ query: priceMutation, variables: { id: variantId, price } }),
  });

  // 2️⃣ Update reviewSnippet metafield
  const metafieldMutation = `
    mutation setReviewSnippet($productId: ID!, $value: String!) {
      metafieldsSet(input: {
        ownerId: $productId,
        metafields: [
          {
            namespace: "custom",
            key: "reviewSnippet",
            type: "single_line_text_field",
            value: $value
          }
        ]
      }) {
        metafields {
          id
          key
          value
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": session.accessToken,
    },
    body: JSON.stringify({ query: metafieldMutation, variables: { productId, value: reviewSnippet } }),
  });
}
