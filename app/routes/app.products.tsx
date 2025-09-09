// app/routes/app.products.tsx

import { useLoaderData, Form } from "@remix-run/react";
import { json, redirect } from "@remix-run/node";
import { getProducts, updateProduct, authenticate } from "../shopify.server";

type LoaderData = {
  products: {
    id: string;
    title: string;
    image: string;
    variantId: string;
    price: string;
    reviewSnippet: string;
  }[];
};

// -------------------- Loader --------------------
export const loader = async ({ request }: any) => {
  const session = await authenticate(request);
  const products = await getProducts(session);
  return json<LoaderData>({ products });
};

// -------------------- Action (update form) --------------------
export const action = async ({ request }: any) => {
  const formData = await request.formData();
  const productId = formData.get("productId") as string;
  const variantId = formData.get("variantId") as string;
  const price = formData.get("price") as string;
  const reviewSnippet = formData.get("reviewSnippet") as string;

  const session = await authenticate(request);
  await updateProduct(session, productId, variantId, price, reviewSnippet);

  return redirect("/app/products");
};

// -------------------- Admin UI Component --------------------
export default function ProductsPage() {
  const { products } = useLoaderData<LoaderData>();

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif" }}>
      <h1 style={{ marginBottom: "1rem" }}>Products List</h1>

      {products.map((product) => (
        <Form
          method="post"
          key={product.id}
          style={{
            border: "1px solid #ddd",
            borderRadius: "8px",
            padding: "1rem",
            marginBottom: "1rem",
            display: "flex",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          <div>
            <img
              src={product.image}
              alt={product.title}
              width={80}
              style={{ borderRadius: "4px" }}
            />
          </div>

          <div style={{ flex: 1 }}>
            <h2 style={{ margin: 0 }}>{product.title}</h2>

            <label>
              Price:
              <input
                type="text"
                name="price"
                defaultValue={product.price}
                style={{ marginLeft: "0.5rem" }}
              />
            </label>

            <br />

            <label>
              Review Snippet:
              <input
                type="text"
                name="reviewSnippet"
                defaultValue={product.reviewSnippet}
                style={{ marginLeft: "0.5rem", width: "100%" }}
              />
            </label>
          </div>

          <input type="hidden" name="productId" value={product.id} />
          <input type="hidden" name="variantId" value={product.variantId} />
          <button type="submit">Update</button>
        </Form>
      ))}
    </div>
  );
}
