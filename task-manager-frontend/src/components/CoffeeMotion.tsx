import { Component, createRef, type ReactNode } from 'react';
import { columns, type Task } from '../pages/board';

type Props = { tasks: Task[]; children: ReactNode };
type Snapshot = { id: number; forward: boolean; card: DOMRect; icon: DOMRect; siblings: Map<Element, number> };

const slide = { duration: 510, easing: 'cubic-bezier(.23,.75,.25,1)' };
const duration = 1360;
const beans = ['#b06032', '#803f23', '#d38948', '#914324', '#b96130'];

// The rim is the origin. Drawing the front of the cup last hides each landing.
function CoffeeFlight() {
    return <svg className="coffee-flight" aria-hidden="true" width="1" height="1"
        stroke="#572f1c" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <g className="flight-cup">
            <ellipse cy="37" rx="42" ry="7" fill="#59341b" opacity=".13" stroke="none" />
            <path d="M-38 34Q0 29 38 34Q33 47 0 44T-38 34Z" fill="#f0c388" />
            <path d="M26 6C52-1 47 26 24 24" fill="none" strokeWidth="10" />
            <path d="M26 6C52-1 47 26 24 24" fill="none" stroke="#89bcc0" strokeWidth="5" />
            <ellipse rx="32" ry="8" fill="#fff1d5" />
            <ellipse rx="28" ry="5" fill="#81421f" stroke="none" />
            <path d="M-20-1Q-11-4 2-3" fill="none" stroke="#de9959" />
        </g>
        {beans.map(color => <g className="flight-bean" key={color}>
            <ellipse rx="7.5" ry="11" fill={color} />
            <path d="M0-11C7-3-7 3 0 11" fill="none" />
            <path d="M-4-4l1-2" stroke="#f6c483" />
        </g>)}
        <g className="flight-cup">
            <path d="M-32 0C-31 49 31 49 32 0Q0 15-32 0Z" fill="#87bfc3" />
            <path d="M-27 10Q-23 22-18 24" fill="none" stroke="#dff0dc" strokeWidth="4" />
            <path d="M0 29C-23 15-5 10 0 17C5 10 23 15 0 29" stroke="none" fill="#fff4d9" />
        </g>
        {[-1, 1, -.55, .45, -.8, .9].map(x =>
            <ellipse className="flight-drop" key={x} data-x={x} rx="3" ry="5" stroke="none" fill="#a45223" />)}
        <g className="flight-steam" fill="none" stroke="#a2683e" strokeWidth="3.5">
            <path d="M-15-10c10-11-11-14-2-26M0-11c12-13-11-16 0-34M15-10c10-11-11-14 0-26" />
        </g>
    </svg>;
}

const translate = (x: number, y: number) => `translate(${x}px,${y}px)`;

function pour(layer: SVGSVGElement, x: number, y: number, inset: number) {
    const travel = translate(x, y);
    layer.animate([{ opacity: 1, offset: 0 }, { opacity: 1, offset: .9 }, { opacity: 0 }], duration);

    for (const cup of layer.querySelectorAll('.flight-cup')) {
        cup.animate([
            { transform: travel + ' scale(.18)', easing: slide.easing },
            { transform: 'scale(1.05)', offset: slide.duration / duration },
            { transform: 'scale(1)', offset: .45 },
            { transform: 'scale(1.06,.91)', offset: .55 },
            { transform: 'scale(1)', offset: .64 },
            { transform: 'scale(1)', offset: .84 },
            { transform: translate(inset, 24) + ' scale(.28)' },
        ], duration);
    }

    layer.querySelectorAll('.flight-bean').forEach((bean, i) => {
        // Slow the horizontal travel near the lip, letting gravity take over.
        const frames = Array.from({ length: 31 }, (_, step) => {
            const t = step / 30;
            const dx = x * (1 - t) ** 2 + (i - 2) * 6 * t;
            const dy = y * (1 - t) + 17 * t - (300 + i * 52) * t * (1 - t);
            return { transform: translate(dx, dy) + ` rotate(${i * 62 + t * 300}deg) scale(${Math.min(1, t * 6)})` };
        });
        bean.animate(frames, { delay: 52 * i, duration: 630 + 18 * i, fill: 'backwards' });
    });

    layer.querySelectorAll<SVGEllipseElement>('.flight-drop').forEach((drop, i) => {
        const dx = Number(drop.dataset.x) * 36;
        drop.animate([
            { transform: 'scale(0)', easing: 'ease-out' },
            { transform: translate(dx * .7, -22 - i * 3) + ` rotate(${dx}deg)`, offset: .44, easing: 'ease-in' },
            { transform: translate(dx, 1) + ' scale(0)' },
        ], { delay: 570 + i * 52, duration: 320, fill: 'backwards' });
    });
    layer.querySelector('.flight-steam')?.animate([
        { transform: 'translateY(9px)', opacity: 0 },
        { opacity: .95, offset: .4 },
        { transform: 'translateY(-20px)', opacity: 0 },
    ], { delay: 820, duration: 520, fill: 'backwards' });
}

// Capture the old position before React moves a card between column subtrees.
// Only committed changes play the effect, including drops and keyboard actions.
export default class CoffeeMotion extends Component<Props, object, Snapshot | null> {
    private board = createRef<HTMLDivElement>();

    getSnapshotBeforeUpdate(previous: Props): Snapshot | null {
        const { tasks } = this.props;
        if (previous.tasks === tasks || !Element.prototype.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
        const index = tasks.findIndex((task, i) => task.id === previous.tasks[i]?.id && task.status !== previous.tasks[i].status);
        if (index < 0) return null;
        const { id, status } = tasks[index];
        const card = this.board.current?.querySelector(`#task-${id}`);
        const icon = card?.querySelector('.coffee');
        if (!card || !icon) return null;
        const from = previous.tasks[index].status;
        const siblings = new Map<Element, number>();
        for (const col of [from, status]) {
            this.board.current?.querySelectorAll(`[data-status="${col}"] article`).forEach(other => {
                if (other !== card) siblings.set(other, other.getBoundingClientRect().top);
            });
        }
        return { id, forward: columns.indexOf(status) > columns.indexOf(from), siblings,
            card: card.getBoundingClientRect(), icon: icon.getBoundingClientRect() };
    }

    componentDidUpdate(_: Props, _state: object, before: Snapshot | null) {
        if (!before) return;
        const board = this.board.current!;
        const card = board.querySelector(`#task-${before.id}`);
        const icon = card?.querySelector('.coffee');
        const layer = board.querySelector<SVGSVGElement>('.coffee-flight')!;
        layer.getAnimations({ subtree: true }).forEach(a => a.cancel());
        if (!card || !icon || !before.card.width) return;

        const end = card.getBoundingClientRect();
        const target = icon.getBoundingClientRect();
        const origin = board.getBoundingClientRect();
        if (!end.width) return;
        for (const [other, top] of before.siblings) {
            const distance = top - other.getBoundingClientRect().top;
            if (distance && Math.abs(distance) < 300) {
                other.animate([{ transform: translate(0, distance) }, { transform: translate(0, 0) }], slide);
            }
        }
        const dx = before.card.x - end.x;
        const dy = before.card.y - end.y;
        const nearby = Math.abs(dy) < 300;
        card.animate([
            { transform: translate(nearby ? dx : 0, nearby ? dy : Math.sign(dy) * 32), zIndex: 2 },
            { transform: 'translate(0,0)', zIndex: 2 },
        ], slide);
        if (!before.forward) return;

        // In stacked columns the next task may be several screens away.
        const visible = target.top > 110 && target.bottom < innerHeight - 16;
        const anchor = visible ? target : before.icon;
        const inset = icon.closest('button') ? 36 : 14;
        const x = anchor.x + anchor.width / 2 - inset;
        const y = Math.max(120, Math.min(innerHeight - 52, anchor.y + anchor.height / 2 - 26));
        const position = translate(x - origin.x, y - origin.y);
        layer.animate([{ transform: position }, { transform: position }], duration);
        const fly = visible && nearby && Math.abs(dx) > 20;
        pour(layer, fly ? before.icon.x + before.icon.width / 2 - x : -Math.min(140, x - 30),
            fly ? before.icon.y + before.icon.height / 2 - y : 12, inset);
        if (visible) icon.animate([{ opacity: 0 }, { opacity: 0, offset: .86 }, { opacity: 1 }], duration);
    }

    render() {
        return <div ref={this.board} className="kanban-board">
            {this.props.children}
            <CoffeeFlight />
        </div>;
    }
}
