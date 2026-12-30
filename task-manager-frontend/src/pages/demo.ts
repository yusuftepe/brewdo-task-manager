import type { Board, Status, Task } from './board';

function card(id: number, status: Status, title: string, description: string, assigneeId: number, days: number): Task {
    const due = new Date();
    due.setDate(due.getDate() + days);
    return { id, status, title, description, assigneeId, dueDate: due.toLocaleDateString('sv-SE') };
}

export function sampleBoard(): Board {
    return {
        project: { name: 'Mobil uygulama', description: 'İlk sürüm için tasarım, geliştirme ve yayın hazırlıkları' },
        members: [
            { id: 1, name: 'Selin Kaya', email: 'selin@example.test', role: 'OWNER', currentUser: true },
            { id: 2, name: 'Can Deniz', email: 'can@example.test', role: 'MEMBER', currentUser: false },
            { id: 3, name: 'Ece Yıldız', email: 'ece@example.test', role: 'MEMBER', currentUser: false },
        ],
        tasks: [
            card(1, 'TODO', 'Bildirim tercihleri', 'Kullanıcılar e-posta ve uygulama bildirimlerini ayrı ayrı yönetebilsin.', 2, 5),
            card(2, 'TODO', 'Mağaza görselleri', 'Telefon ve tablet için ekran görüntülerini hazırla.', 3, 7),
            card(3, 'IN_PROGRESS', 'Kayıt akışı', 'E-posta doğrulama adımını kayıt ekranına bağla.', 1, 1),
            card(4, 'IN_PROGRESS', 'Karanlık tema', 'Gece modunda metin kontrastını kontrol et.', 3, 3),
            card(5, 'DONE', 'Kullanıcı görüşmeleri', 'İlk beş görüşmeden çıkan bulguları ekiple paylaş.', 1, -2),
            card(6, 'DONE', 'API sözleşmesi', 'Profil ve oturum uç noktalarını belgele.', 2, -1),
        ],
    };
}
