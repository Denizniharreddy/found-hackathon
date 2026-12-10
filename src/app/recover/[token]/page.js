import RecoverClient from "./RecoverClient";

export const instant = false;

export default async function RecoverPage({ params }) {
  const { token } = await params;
  return <RecoverClient token={token} />;
}
