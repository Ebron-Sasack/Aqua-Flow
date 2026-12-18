import {httpsCallable} from "firebase/functions";
import {functions} from "../config/firebase";

export interface Category {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  displayOrder: number;
  status: "active" | "inactive";
}
type CategoryPayload = Omit<Category, "id"> & {categoryId?: string};
const list = httpsCallable<void, {success: boolean; categories: Category[]}>(functions, "getCategories");
const save = httpsCallable<CategoryPayload, {success: boolean; categoryId: string}>(functions, "saveCategory");
const deactivate = httpsCallable<{categoryId: string}, {success: boolean}>(functions, "deactivateCategory");
export async function getCategories() { return (await list()).data.categories ?? []; }
export async function saveCategory(payload: CategoryPayload) { return (await save(payload)).data; }
export async function deactivateCategory(categoryId: string) { await deactivate({categoryId}); }
