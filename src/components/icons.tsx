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
  logo: (props: SVGProps<SVGSVGElement>) => (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
    </svg>
  ),
};
