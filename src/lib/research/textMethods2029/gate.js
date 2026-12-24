// The laboratory of the methods is private: only the owner's review build names it. The product is built without the name, so the room, its address and
// its files are not in it. Opening it to visitors is a decision of the owner, and is not made by changing this line in a review.
// In this form the build folds it to false, and no word of the room stays in the product.
export const METHODS_LAB = import.meta.env ? import.meta.env.VITE_ROYAL_METHODS_LAB === "owner-only" && import.meta.env.VITE_BOOK_PUBLICATION_REVIEW_PREVIEW === "true" : false;
