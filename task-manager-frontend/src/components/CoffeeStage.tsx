import type { Status } from '../pages/board';

const art = {
    TODO: <>
        <g transform="rotate(33 15 18)">
            <ellipse cx="15" cy="18" rx="8.7" ry="13" fill="#bf7645" />
            <path d="M15 5c5 10-5 14 0 26" />
            <path d="M10 13q.6-2 2-3.5" stroke="#f3c089" />
        </g>
        <g transform="rotate(-49 28 28)">
            <ellipse cx="28" cy="28" rx="8" ry="12" fill="#965331" />
            <path d="M28 16c-5 8 5 14 0 24" />
            <path d="M32 21q1 1 1.3 3" stroke="#eab486" />
        </g>
    </>,
    IN_PROGRESS: <>
        <path d="M34 23c10-3 9 10 1 10" strokeWidth="3" />
        <path fill="#fff5dc" d="M11 19h21c-1 6 6 10 4 16-1 5-27 5-29 0-2-6 6-10 4-16Z" />
        <path fill="#995127" stroke="none" d="M11 29c8-3 15 2 21-1 5 8 0 9-11 9S6 36 11 29Z" />
        <path className="coffee-drop" d="M21 22q-4 5 0 5t0-5" fill="#753e22" stroke="none" />
        <path fill="#e6a245" d="M6 6h30l-8 13H14Z" />
        <path d="m14 9 3 6m4-6v6m7-6-3 6" stroke="#fff0bc" />
        <path d="M8 19h26" strokeWidth="3" />
    </>,
    DONE: <>
        <g className="coffee-steam" stroke="#a46336">
            <path d="M13 12c4-4-4-5 0-9m7 8c4-4-4-5 0-10m7 11c4-4-4-5 0-9" />
        </g>
        <path d="M33 18c11-4 9 11-2 11" strokeWidth="3" />
        <path d="M6 17h28c0 9-3 19-14 19S6 26 6 17Z" fill="#82b4ba" />
        <ellipse cx="20" cy="17" rx="14" ry="2.6" fill="#774025" stroke="#f5e4c8" strokeWidth="1.6" />
        <path d="M4 36q16 6 32 0Z" fill="#f6d6a6" />
        <path d="M20 31c-2-2-6-4-4-7 1-1 3-1 4 1 1-2 3-2 4-1 2 3-2 5-4 7" stroke="none" fill="#fff8df" />
    </>,
};

export default function CoffeeStage({ status }: { status: Status }) {
    return <svg aria-hidden="true" className="coffee" viewBox="0 0 44 44" fill="none"
        stroke="#603920" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {art[status]}
    </svg>;
}
