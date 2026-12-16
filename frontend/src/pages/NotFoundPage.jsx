import Button from '../components/common/Button'

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md py-24 text-center">
      <h1 className="text-5xl text-burgundy">Page not found</h1>
      <p className="mt-3 text-ink/70">That address does not match any page. Check the link or go back home.</p>
      <Button to="/" className="mt-6">Back to home</Button>
    </div>
  )
}
