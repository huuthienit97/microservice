/**
 * Shared Content Layout
 * Simple layout for public shared content without navigation
 */

export default function SharedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      {children}
    </div>
  );
}