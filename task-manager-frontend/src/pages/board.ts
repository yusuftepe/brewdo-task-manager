export const columns = ['TODO', 'IN_PROGRESS', 'DONE'] as const;
export type Status = typeof columns[number];
export const titles = { TODO: 'Yapılacak', IN_PROGRESS: 'Devam ediyor', DONE: 'Tamamlandı' };

export interface TaskFields {
    title: string;
    description: string | null;
    assigneeId: number | null;
    dueDate: string | null;
}

export interface Task extends TaskFields {
    id: number;
    status: Status;
}

export interface Member {
    id: number;
    email: string;
    name: string;
    role: 'OWNER' | 'MEMBER';
    currentUser: boolean;
}

export interface Board {
    project: { name: string; description: string };
    tasks: Task[];
    members: Member[];
}
