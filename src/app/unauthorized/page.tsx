import Link from "next/link";

export const metadata = { title: "Access not approved · RAMSport" };

export default function UnauthorizedPage() {
  return <main className="unauthorized-page"><section className="unauthorized-card"><p className="eyebrow">ACCESS NOT APPROVED</p><h1>Your account is not authorized for RAMSport.</h1><p>Your organization or email address needs an active subscription authorization. Contact the RAMSport administrator after your subscription is confirmed.</p><Link className="primary-button" href="/login">Back to sign in</Link></section></main>;
}
