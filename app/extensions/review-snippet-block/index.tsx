// app/extensions/review-snippet-block/index.tsx
import { useEffect, useState } from "react";
import { BlockComponent, useBlockProps } from "@shopify/app-bridge-react";

type ReviewSnippetProps = {
  productId: string;
};

export default function ReviewSnippetBlock({ productId }: ReviewSnippetProps) {
  const [review, setReview] = useState<string>("");
  const blockProps = useBlockProps();

  useEffect(() => {
    async function fetchReview() {
      try {
        const res = await fetch(`/api/reviews?productId=${productId}`);
        if (res.ok) {
          const data = await res.json();
          setReview(data.reviewSnippet || "");
        } else {
          console.error("Failed to fetch review snippet");
        }
      } catch (err) {
        console.error(err);
      }
    }

    fetchReview();
  }, [productId]);

  return (
    <div
      {...blockProps}
      style={{
        padding: "1rem",
        backgroundColor: "#f7f7f7",
        borderRadius: "8px",
      }}
    >
      <strong>Customer Review:</strong>
      <p>{review || "No review snippet available."}</p>
    </div>
  );
}
