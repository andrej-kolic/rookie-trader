import { Link } from '@tanstack/react-router';

/** Shown in place of a page when no route matches the address. */
export function NotFound() {
  return (
    <main
      className="flex flex-col items-center justify-center gap-4"
      data-testid="not-found"
    >
      <h1 className="text-[20px]">Page not found</h1>
      <Link to="/" className="text-primary hover:underline">
        Go to the Trade page
      </Link>
    </main>
  );
}
