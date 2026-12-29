import { CapeLink, clothImage } from '@/components/cape';
import { Wordmark } from '@/components/studio-ui';

export default function NotFound() {
  return (
    <main className="cape-cloth flex min-h-[100dvh] flex-col justify-between px-5 py-4 text-ivory md:px-10" style={clothImage}>
      <Wordmark />
      <div className="pb-10">
        <h1 className="display max-w-[10ch] text-[clamp(3.5rem,11vw,10rem)]">No chair at this address.</h1>
        <CapeLink href="/" className="btn btn-ivory mt-8" data-testid="link-return">Back to the studio</CapeLink>
      </div>
    </main>
  );
}
