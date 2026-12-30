import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import desk from '../assets/mola.webp';
import api, { errorMessage } from '../api/axios';

interface Project {
    id: number;
    name: string;
    description: string;
}

function ProjectsPage() {
    const [projects, setProjects] = useState<Project[]>([]);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem('token');
        navigate('/login');
    };

    useEffect(() => {
        const controller = new AbortController();
        api.get<Project[]>('/projects', { signal: controller.signal })
            .then(response => setProjects(response.data))
            .catch(err => {
                if (!controller.signal.aborted) setError(errorMessage(err, 'Projeler yüklenemedi.'));
            })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, []);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) return;

        setSubmitting(true);
        try {
            setError('');
            const response = await api.post<Project>('/projects', { name, description });
            setProjects(prev => [...prev, response.data]);
            setName('');
            setDescription('');
        } catch (err: unknown) {
            setError(errorMessage(err, 'Proje oluşturulamadı.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div>
            {/* Top Navigation */}
            <header className="app-header">
                <div className="brand">
                    <div className="brand-icon">✓</div>
                    <span>Task Manager</span>
                </div>
                <div className="header-actions">
                    <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
                        Çıkış Yap
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <main className="page-container projects">
                <section className="welcome">
                    <div className="welcome-copy">
                        <h1>Projelerim</h1>
                        <p>Hoş geldin. Bugün nereden başlayalım?</p>
                    </div>
                    <img src={desk} alt="" width="1080" height="360" draggable="false" />
                </section>

                {/* Create Project Form */}
                <div className="card" style={{ marginBottom: '32px' }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '16px' }}>
                        Yeni Proje Oluştur
                    </h3>
                    <form className="form-inline" onSubmit={handleCreate}>
                        <input
                            className="form-input"
                            placeholder="Proje Adı (örn: E-Ticaret Platformu)"
                            maxLength={100} value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                        <input
                            className="form-input"
                            placeholder="Açıklama (opsiyonel)"
                            maxLength={255} value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />
                        <button type="submit" className="btn btn-primary" disabled={submitting || loading}>
                            {submitting ? 'Ekleniyor...' : '+ Proje Oluştur'}
                        </button>
                    </form>
                </div>

                {error && <p className="auth-error" role="alert">{error}</p>}
                {loading ? (
                    <div className="empty-state">Projeler yükleniyor...</div>
                ) : projects.length === 0 && !error ? (
                    <div className="card empty-state">
                        <p style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '6px' }}>
                            İlk projen için yer hazır
                        </p>
                        <p style={{ color: 'var(--text-muted)' }}>
                            Başlamak için projene bir isim vermen yeterli.
                        </p>
                    </div>
                ) : (
                    <div className="project-grid">
                        {projects.map((project) => (
                            <div
                                key={project.id}
                                className="project-card"
                                onClick={() => navigate(`/projects/${project.id}`)}
                            >
                                <div className="project-card-header">
                                    <div className="project-icon">
                                        {project.name.charAt(0).toUpperCase()}
                                    </div>
                                    <h3 className="project-name">{project.name}</h3>
                                </div>
                                <p className="project-desc">
                                    {project.description || 'Herhangi bir açıklama girilmedi.'}
                                </p>
                                <div className="project-footer">
                                    <span>Panoya Git</span>
                                    <span>→</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}

export default ProjectsPage;
