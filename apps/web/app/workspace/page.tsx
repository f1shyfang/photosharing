import { auth } from "@clerk/nextjs/server";
import { GalleryWorkspace } from "../workspace";

export default async function WorkspacePage() {
  const { isAuthenticated, redirectToSignIn } = await auth();

  if (!isAuthenticated) {
    return redirectToSignIn();
  }

  return <GalleryWorkspace />;
}
