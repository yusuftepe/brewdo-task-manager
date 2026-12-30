import { useEffect, useRef, type ReactNode } from 'react';

export default function BoardDialog({ title, close, children }: {
    title: string; close: () => void; children: ReactNode;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const dialog = ref.current!;
        dialog.showModal();
        return () => dialog.close();
    }, []);

    return <dialog ref={ref} className="modal-card" aria-labelledby="dialog-title"
        onCancel={event => { event.preventDefault(); close(); }}>
        <h2 id="dialog-title">{title}</h2>
        {children}
    </dialog>;
}
