export const metadata = { title: "Privacy — WardrobeAI" };

export default function PrivacyPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl font-bold mb-2" style={{ color: "var(--text)" }}>Privacy</h1>
      <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>A short, plain-language summary for this demo.</p>

      <div className="space-y-5 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        <section>
          <h2 className="font-semibold mb-1" style={{ color: "var(--text)" }}>Shared demo account</h2>
          <p>&ldquo;View live demo&rdquo; signs everyone into one shared account. Anything you upload or save there can be seen by other visitors, so please don&apos;t upload photos you want to keep private.</p>
        </section>
        <section>
          <h2 className="font-semibold mb-1" style={{ color: "var(--text)" }}>What happens to your photos</h2>
          <p>Clothing photos are stored in the app&apos;s cloud storage and are reachable by their link. To tag and cut out items they are sent to AI services (Groq for tagging and styling, remove.bg for backgrounds). Virtual try-on photos may be processed by a public Hugging Face model.</p>
        </section>
        <section>
          <h2 className="font-semibold mb-1" style={{ color: "var(--text)" }}>Shopping search</h2>
          <p>Product searches go through SerpApi (Google Shopping). Your search text is shared with them; nothing else.</p>
        </section>
        <section>
          <h2 className="font-semibold mb-1" style={{ color: "var(--text)" }}>Removing your data</h2>
          <p>Delete any item, look or saved canvas from inside the app. Deleting an item also removes its photo from storage.</p>
        </section>
      </div>
    </div>
  );
}
