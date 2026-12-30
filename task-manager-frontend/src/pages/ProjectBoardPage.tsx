import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage } from '../api/axios';
import BoardDialog from '../components/BoardDialog';
import { columns, titles, type Board, type Member, type Status, type Task } from './board';
import { sampleBoard } from './demo';
import CoffeeMotion from '../components/CoffeeMotion';
import CoffeeStage from '../components/CoffeeStage';
import desk from '../assets/mola-awake.webp';

type Editor = 'new' | 'member' | Task | null;

export default function ProjectBoardPage({ demo = false }: { demo?: boolean }) {
    const { id } = useParams();
    return <ProjectBoard key={id} demo={demo} url={`/projects/${id}`} />;
}

function ProjectBoard({ url, demo }: { url: string; demo: boolean }) {
    const navigate = useNavigate();
    const [board, setBoard] = useState<Board | null>(() => demo ? sampleBoard() : null);
    const [error, setError] = useState('');
    const [editor, setEditor] = useState<Editor>(null);
    const [busy, setBusy] = useState(false);
    const [over, setOver] = useState<Status | null>(null);
    const drag = useRef<{ x: number; y: number; pointer: number; moving: boolean } | null>(null);

    useEffect(() => {
        if (demo) return;
        const controller = new AbortController();
        const options = { signal: controller.signal };
        Promise.all([
            api.get<Board['project']>(url, options),
            api.get<Member[]>(url + '/members', options),
            api.get<Task[]>(url + '/tasks', options),
        ]).then(([project, members, tasks]) => {
            if (!controller.signal.aborted) setBoard({ project: project.data, members: members.data, tasks: tasks.data });
        }).catch(err => {
            if (!controller.signal.aborted) setError(errorMessage(err, 'Pano yüklenemedi.'));
        });
        return () => controller.abort();
    }, [url, demo]);

    if (!board) return <main className="page-container">
        <p role="status">{error || 'Pano yükleniyor…'}</p>
        {error && <Link to="/projects">Projelere dön</Link>}
    </main>;

    const { project, tasks, members } = board;
    const me = members.find(m => m.currentUser);
    const owner = me?.role === 'OWNER';
    const editing = typeof editor === 'object' ? editor : null;
    const completed = tasks.filter(t => t.status === 'DONE').length;
    const open = (next: Editor) => { setError(''); setEditor(next); };

    async function run(change: () => Promise<void>) {
        if (busy) return;
        setBusy(true);
        setError('');
        try {
            await change();
            setEditor(null);
        } catch (err) {
            setError(errorMessage(err, 'İşlem tamamlanamadı. Tekrar deneyin.'));
        } finally {
            setBusy(false);
        }
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const value = (key: string) => String(data.get(key) || '').trim();
        if (editor === 'member') {
            return run(async () => {
                const result = await api.post<Member>(url + '/members', { email: value('email'), role: value('role') });
                setBoard({ project, tasks, members: [...members, result.data] });
            });
        }
        const fields = { title: value('title'), description: value('description'),
            assigneeId: Number(value('assigneeId')) || null, dueDate: value('dueDate') || null };
        if (!fields.title) return setError('Görev başlığı gerekli.');
        return run(async () => {
            let saved: Task;
            if (demo) {
                saved = { ...fields, id: editing?.id ?? Date.now(), status: editing?.status ?? 'TODO' };
            } else {
                const result = editing ? await api.put<Task>(url + '/tasks/' + editing.id, fields)
                    : await api.post<Task>(url + '/tasks', fields);
                saved = result.data;
            }
            setBoard({ project, members, tasks: editing ?
                tasks.map(t => t.id === saved.id ? saved : t) : [...tasks, saved] });
        });
    }

    function remove(task: Task) {
        if (!confirm('“' + task.title + '” görevi silinsin mi?')) return;
        return run(async () => {
            if (!demo) await api.delete(url + '/tasks/' + task.id);
            setBoard({ project, members, tasks: tasks.filter(t => t.id !== task.id) });
        });
    }

    function removeMember(member: Member) {
        if (!confirm(member.currentUser ? 'Projeden ayrılmak istiyor musunuz?' : member.name + ' projeden çıkarılsın mı?')) return;
        return run(async () => {
            await api.delete(url + '/members/' + member.id);
            if (member.currentUser) return void navigate('/projects', { replace: true });
            setBoard({ project, members: members.filter(m => m.id !== member.id),
                tasks: tasks.map(t => t.assigneeId === member.id ? { ...t, assigneeId: null } : t) });
        });
    }

    function move(task: Task, status: Status) {
        if (task.status === status) return;
        return run(async () => {
            const saved = demo ? { ...task, status } :
                (await api.patch<Task>(url + '/tasks/' + task.id + '/status', { status })).data;
            setBoard({ project, members, tasks: tasks.map(t => t.id === task.id ? saved : t) });
        });
    }

    function target(event: PointerEvent) {
        const col = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-status]');
        return columns.find(c => c === col?.dataset.status) ?? null;
    }

    function start(event: PointerEvent<HTMLElement>) {
        if (busy || !event.isPrimary || event.button !== 0 || (event.target as Element).closest('button,select')) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, moving: false };
    }

    const notice = error && <p className="auth-error" role="alert">{error}</p>;
    // Presentation only. Keep the board, task order and transitions unchanged.
    const personal = me ? tasks.filter(task => task.assigneeId === me.id) : [];
    const inHand = personal.find(task => task.status === 'IN_PROGRESS');
    const next = inHand ?? personal.find(task => task.status === 'TODO');
    const caughtUp = personal.length > 0 && !next;
    const finished = tasks.length > 0 && completed === tasks.length;
    const firstName = me?.name?.trim().split(/\s+/)[0];
    const greeting = finished ? 'Hepinizin eline sağlık' : caughtUp ? 'Eline sağlık' : 'Merhaba';
    const summary = finished ? 'Projede tüm görevler tamamlandı.' :
        caughtUp ? 'Bu projede sana düşen işler tamam. Bir kahve molası?' :
        tasks.length ? 'Sana atanmış açık bir görev yok.' : 'İlk adım için küçük bir görev ekleyebilirsin.';

    return <>
        <header className="app-header">
            <div className="brand"><span className="brand-icon">✓</span>Task Manager</div>
            {demo ? <button className="btn btn-secondary btn-sm" onClick={() => setBoard(sampleBoard())}>Demoyu sıfırla</button> :
                <div className="header-actions">
                    <Link className="btn btn-secondary btn-sm" to="/projects">Projelerim</Link>
                    <button className="btn btn-outline btn-sm" onClick={() => {
                        localStorage.removeItem('token'); navigate('/login');
                    }}>Çıkış yap</button>
                </div>}
        </header>
        <main className="page-container board">
            {demo && <p className="demo-note">Örnek pano · Değişiklikler yalnızca bu sekmede tutulur ve sayfa yenilenince sıfırlanır.</p>}
            <section className="welcome" aria-label="Kişisel özet">
                <div className="welcome-copy" aria-live="polite" aria-atomic="true">
                    <h2>{greeting}{!finished && firstName && <>, <em>{firstName}</em></>}!</h2>
                    {next ? (
                        <p className="resume">
                            {inHand ? 'Kaldığın yerden devam et' : 'Buradan başlayabilirsin'}
                            <a href={`#task-${next.id}`}>{next.title} <span aria-hidden="true">↘</span></a>
                        </p>
                    ) : <p>{summary}</p>}
                </div>
                <img src={desk} alt="" width="1080" height="360" draggable="false" />
            </section>
            <div className="page-title-row">
                <div><h1 className="page-title">{project.name}</h1><p className="page-subtitle">{project.description}</p></div>
                <div className="board-actions">
                    {me && <label className="personal-filter">
                        <input type="checkbox" /> Sadece benimkiler
                    </label>}
                    <button className="btn btn-primary" disabled={busy} onClick={() => open('new')}>+ Görev ekle</button>
                </div>
            </div>
            <div className="members-bar">
                {members.map((m, position) => <span className="member-chip" key={m.id} title={m.email}>
                    <span className="member-avatar" aria-hidden="true" data-tone={position % 3}>{(m.name || m.email).slice(0, 1).toUpperCase()}</span>
                    {m.name || m.email}
                    {m.role === 'OWNER' && <span className="badge-owner">Sahip</span>}
                    {!demo && (owner || m.currentUser) && (m.role !== 'OWNER' || members.filter(p => p.role === 'OWNER').length > 1) &&
                        <button className="remove-member" disabled={busy} aria-label={m.currentUser ? 'Projeden ayrıl' : m.name + ' adlı üyeyi çıkar'}
                            onClick={() => removeMember(m)}>×</button>}
                </span>)}
                {owner && !demo && <button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => open('member')}>+ Üye ekle</button>}
                <div className="progress" role="status" aria-atomic="true">
                    <span>Ekip ilerlemesi <strong>{completed} / {tasks.length}</strong></span>
                    <progress aria-label="Tamamlanan görevler" value={completed} max={tasks.length || 1} />
                </div>
            </div>
            {!editor && notice}
            <CoffeeMotion tasks={tasks}>
                {columns.map((status, index) => {
                    const cards = tasks.filter(t => t.status === status);
                    const mine = personal.filter(task => task.status === status).length;
                    return <section key={status} data-status={status} className={'kanban-col' + (over === status ? ' is-drag-over' : '')}>
                        <h2 className="kanban-col-header">
                            <CoffeeStage status={status} />
                            {titles[status]}
                            <span className="task-count team-count">{cards.length}</span>
                            <span className="task-count mine-count">{mine}</span></h2>
                        <div className="task-list">
                            {!cards.length && <p className="empty-state team-count">Henüz görev yok</p>}
                            {!mine && <p className="empty-state mine-count">{index === 0 ? 'Bekleyen işin yok.' :
                                index === 1 ? 'Şu anda açık bir işin yok.' : 'Bitirdiğin işler burada görünecek.'}</p>}
                            {cards.map(task => {
                                const position = members.findIndex(m => m.id === task.assigneeId);
                                const person = members[position];
                                return <article className="task-card" id={`task-${task.id}`} tabIndex={-1}
                                    data-mine={person?.currentUser || false} data-next={next?.id === task.id} key={task.id} onPointerDown={start}
                                    onPointerMove={event => {
                                        const d = drag.current;
                                        if (!d || d.pointer !== event.pointerId) return;
                                        if (Math.hypot(event.clientX - d.x, event.clientY - d.y) > 7) d.moving = true;
                                        if (d.moving) setOver(target(event));
                                    }}
                                    onLostPointerCapture={() => { drag.current = null; setOver(null); }}
                                    onPointerUp={event => {
                                        const destination = target(event);
                                        if (drag.current?.moving && destination) move(task, destination);
                                        drag.current = null; setOver(null);
                                    }}>
                                    <div className="task-card-top">
                                        <h3 className="task-title">
                                            {status === 'DONE' && <span className="done-mark" aria-hidden="true">✓</span>}
                                            {task.title}
                                        </h3>
                                        <button disabled={busy} className="edit" title="Düzenle" onClick={() => open(task)}>Düzenle</button>
                                    </div>
                                    {task.description && <p className="task-desc">{task.description}</p>}
                                    <div className="task-meta">
                                        <span>
                                            {person && <span className="member-avatar" aria-hidden="true" data-tone={position % 3}>
                                                {(person.name || person.email).slice(0, 1).toUpperCase()}
                                            </span>}
                                            {person ? person.name || person.email : 'Atanmamış'}
                                        </span>
                                        {task.dueDate && <time dateTime={task.dueDate} title="Son tarih">
                                            {new Date(task.dueDate + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </time>}
                                    </div>
                                    <div className="task-status-bar">
                                        {index > 0 && <button className="status-btn" disabled={busy} onClick={() => move(task, columns[index - 1])}>← Geri</button>}
                                        {index < 2 && <button className="status-btn forward" disabled={busy} onClick={() => move(task, columns[index + 1])}>
                                            <CoffeeStage status={status} />
                                            {index === 0 ? 'Başla' : 'Tamamla'}
                                        </button>}
                                        {status === 'DONE' && <CoffeeStage status={status} />}
                                    </div>
                                </article>;
                            })}
                        </div>
                    </section>;
                })}
            </CoffeeMotion>
        </main>
        {editor && <BoardDialog title={editor === 'member' ? 'Üye ekle' : editing ? 'Görevi düzenle' : 'Yeni görev'}
            close={() => { if (!busy) open(null); }}>
            <form className="auth-form" onSubmit={submit}>
                {notice}
                {editor === 'member' ? <>
                    <label>Kayıtlı e-posta adresi<input className="form-input" type="email" name="email" required /></label>
                    <label>Rol<select className="form-input" name="role">
                        <option value="MEMBER">Üye</option><option value="OWNER">Proje sahibi</option>
                    </select></label>
                </> : <>
                    <label>Görev başlığı<input className="form-input" name="title" required maxLength={150} defaultValue={editing?.title} /></label>
                    <label>Açıklama<textarea className="form-input" name="description" maxLength={255} rows={3} defaultValue={editing?.description ?? ''} /></label>
                    <label>Sorumlu<select className="form-input" name="assigneeId" defaultValue={editing?.assigneeId ?? ''}>
                        <option value="">Atanmamış</option>
                        {members.map(m => <option key={m.id} value={m.id}>{m.name || m.email}</option>)}
                    </select></label>
                    <label>Son tarih<input className="form-input" type="date" name="dueDate" defaultValue={editing?.dueDate ?? ''} /></label>
                </>}
                <div className="dialog-actions">
                    {editing && <button className="btn danger" type="button" disabled={busy} onClick={() => remove(editing)}>Sil</button>}
                    <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => open(null)}>İptal</button>
                    <button className="btn btn-primary" disabled={busy}>Kaydet</button>
                </div>
            </form>
        </BoardDialog>}
    </>;
}
