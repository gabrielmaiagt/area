import type { SVGProps } from "react";

export const Icons = {
  google: (props: SVGProps<SVGSVGElement>) => (
    <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
      <title>Google</title>
      <path
        d="M12.48 10.92v3.28h7.84c-.24 1.84-.85 3.18-1.73 4.1-1.02 1.08-2.62 1.8-4.72 1.8-5.6 0-10.2-4.5-10.2-10.1s4.6-10.1 10.2-10.1c3.1 0 5.25 1.25 6.45 2.4l2.1-2.1C18.6.4 15.9 0 12.48 0 5.6 0 0 5.5 0 12.3s5.6 12.3 12.48 12.3c3.4 0 6.2-1.1 8.25-3.25 2.1-2.1 2.8-5.2 2.8-7.9v-.6z"
        fill="currentColor"
      />
    </svg>
  ),
  logo: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="https://i.postimg.cc/qRMw2F8T/logo-escura.png" alt="Fluxo de Páginas Logo" {...props} />
  ),
};
