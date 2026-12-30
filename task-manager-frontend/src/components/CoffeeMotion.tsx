import { Component, createRef, useId, type ReactNode } from 'react';
import { columns, type Task } from '../pages/board';

type Props = { tasks: Task[]; children: ReactNode };
type Snapshot = {
    id: number;
    effect: 'brew' | 'serve' | null;
    card: DOMRect;
    icon: DOMRect;
    siblings: Map<Element, number>;
};

const slide = { duration: 510, easing: 'cubic-bezier(.23,.75,.25,1)' };
const duration = 1640;
const beans = ['#b06032', '#803f23', '#d38948', '#914324', '#b96130'];

// The spout is (0, 0). The glass rotates around it while the coffee stays level.
function Carafe() {
    const clip = useId();
    const glass = 'M-45 2Q-45 10-53 25Q-61 42-43 44Q-27 46-11 44Q6 42-2 25L-10 10L0 0Q-23 3-45 2Z';
    return <>
        <clipPath id={clip}><path d={glass} /></clipPath>
        <path d="M-44 8C-70 2-74 29-52 31" fill="none" strokeWidth="9" />
        <path d="M-44 8C-70 2-74 29-52 31" fill="none" strokeWidth="4" stroke="#c78448" />
        <path d={glass} fill="#fff6dd" />
        <g clipPath={`url(#${clip})`}>
            <g className="flight-level" transform="translate(0 16)">
                <rect x="-80" width="160" height="100" fill="#8c421f" stroke="none" />
                <path d="M-80 2H80" strokeWidth="4" stroke="#cc7937" />
            </g>
        </g>
        <path d={glass} fill="none" />
        <path d="M-46 6H-12" strokeWidth="5" />
        <path d="M-44 6H-16" strokeWidth="2" stroke="#edac57" />
        <path d="M-47 26Q-51 34-47 36M-43 20l1-2" stroke="#fff" strokeWidth="3.5" opacity=".85" fill="none" />
    </>;
}

function CoffeeFlight() {
    return <svg className="coffee-flight" aria-hidden="true" width="1" height="1"
        stroke="#572f1c" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <g className="flight-brew" opacity="0">
            <g className="flight-brewer">
                <ellipse cy="42" rx="33" ry="5" fill="#59341b" opacity=".13" stroke="none" />
                <g transform="translate(27 -3)"><Carafe /></g>
                {[0, 1, 2, 3].map(i => <path key={i} className="flight-drip" opacity="0"
                    d="M0 0q-7 10 0 10T0 0" stroke="none" fill="#883a19" />)}
                <ellipse cy="-29" rx="32" ry="7" fill="#fff1d5" />
                <ellipse cy="-29" rx="27" ry="4" stroke="none" fill="#93502d" />
            </g>
            {beans.map(color => <g className="flight-bean" key={color}>
                <ellipse rx="7.5" ry="11" fill={color} />
                <path d="M0-11C7-3-7 3 0 11" fill="none" />
                <path d="M-4-4l1-2" stroke="#f6c483" />
            </g>)}
            {/* The near side of the filter masks the beans on landing. */}
            <g className="flight-brewer">
                <path d="M-32-29Q0-15 32-29L16-4H-16Z" fill="#e6a245" />
                <path d="M-18-19l6 10m6-9 2 9m10-9-2 9m14-10-6 10" stroke="#fff0bc" strokeWidth="3" />
                <path d="M-23-4H23" strokeWidth="5" />
            </g>
        </g>
        <g className="flight-serve" opacity="0">
            <g className="flight-cup">
                <ellipse cy="37" rx="42" ry="7" fill="#59341b" opacity=".13" stroke="none" />
                <path d="M-38 34Q0 29 38 34Q33 47 0 44T-38 34Z" fill="#f0c388" />
                <path d="M26 6C52-1 47 26 24 24" fill="none" strokeWidth="10" />
                <path d="M26 6C52-1 47 26 24 24" fill="none" stroke="#89bcc0" strokeWidth="5" />
                <ellipse rx="32" ry="8" fill="#fff1d5" />
                <g className="flight-fill">
                    <ellipse rx="28" ry="5" fill="#81421f" stroke="none" />
                    <path d="M-20-1Q-11-4 2-3" fill="none" stroke="#de9959" />
                </g>
                <path d="M-32 0C-31 49 31 49 32 0Q0 15-32 0Z" fill="#87bfc3" />
                <path d="M-27 10Q-23 22-18 24" fill="none" stroke="#dff0dc" strokeWidth="4" />
                <path d="M0 29C-23 15-5 10 0 17C5 10 23 15 0 29" stroke="none" fill="#fff4d9" />
            </g>
            <g className="flight-stream" fill="none" strokeDasharray="1" strokeDashoffset="1">
                <path d="M-12-60C-1-53-4-29-3 1" pathLength="1" strokeWidth="7" stroke="#853e1c" />
                <path d="M-11-60C0-53-3-29-2 1" pathLength="1" strokeWidth="2" stroke="#dc8b46" />
            </g>
            <g className="flight-pitcher"><Carafe /></g>
            <ellipse className="flight-ripple" cx="-3" rx="12" ry="3" fill="none" stroke="#f4b76e" strokeWidth="1.6" />
            <g className="flight-steam" fill="none" stroke="#a2683e" strokeWidth="3.5">
                <path d="M-15-10c10-11-11-14-2-26M0-11c12-13-11-16 0-34M15-10c10-11-11-14 0-26" />
            </g>
        </g>
    </svg>;
}

const translate = (x: number, y: number) => `translate(${x}px,${y}px)`;

function brew(scene: Element, x: number, y: number, inset: number) {
    for (const part of scene.querySelectorAll('.flight-brewer')) {
        part.animate([
            { transform: translate(x, y) + ' scale(.18)', easing: slide.easing },
            { transform: 'scale(1.05)', offset: slide.duration / duration },
            { transform: 'scale(1)', offset: .37 },
            { transform: 'scale(1.04,.95)', offset: .46 },
            { transform: 'scale(1)', offset: .54 },
            { transform: 'scale(1)', offset: .84 },
            { transform: translate(inset, 24) + ' scale(.28)' },
        ], duration);
    }

    scene.querySelectorAll('.flight-bean').forEach((bean, i) => {
        const frames = Array.from({ length: 31 }, (_, step) => {
            const t = step / 30;
            const dx = x * (1 - t) ** 2 + (i - 2) * 6 * t;
            const dy = y * (1 - t) - 13 * t - (300 + i * 52) * t * (1 - t);
            return { transform: translate(dx, dy) + ` rotate(${i * 62 + t * 300}deg) scale(${Math.min(1, t * 6)})` };
        });
        bean.animate(frames, { delay: 52 * i, duration: 630 + 18 * i, fill: 'backwards' });
    });

    scene.querySelectorAll('.flight-drip').forEach((drop, i) => {
        drop.animate([
            { transform: 'scale(.5)', opacity: 0 },
            { opacity: 1, offset: .2 },
            { transform: translate(0, 32 - i * 6), opacity: 1 },
        ], { delay: 675 + i * 139, duration: 210, easing: 'ease-in' });
    });
    scene.querySelector('.flight-level')!.animate([
        { transform: translate(0, 46) }, { transform: translate(0, 16) },
    ], { delay: 815, duration: 530, fill: 'backwards' });
}

function serve(scene: Element, x: number, y: number, inset: number) {
    scene.querySelector('.flight-cup')!.animate([
        { transform: translate(x, y) + ' scale(.18)', easing: slide.easing },
        { transform: 'scale(1.05)', offset: .29 },
        { transform: 'scale(1)', offset: .35 },
        { transform: 'scale(1)', offset: .86 },
        { transform: translate(inset, 24) + ' scale(.28)' },
    ], duration);

    const spout = translate(-12, -60);
    scene.querySelector('.flight-pitcher')!.animate([
        { transform: translate(x, y) + ' rotate(0deg) scale(.32)', easing: slide.easing },
        { transform: spout + ' rotate(0deg) scale(1)', offset: .27 },
        { transform: spout + ' rotate(33deg) scale(1)', offset: .36 },
        { transform: spout + ' rotate(82deg) scale(1)', offset: .66, opacity: 1 },
        { transform: translate(-51, -64) + ' rotate(0deg) scale(.45)', offset: .8, opacity: 0 },
        { opacity: 0 },
    ], duration);
    scene.querySelector('.flight-level')!.animate([
        { transform: 'translateY(16px)' },
        { transform: 'rotate(0deg) translateY(16px)', offset: .27 },
        { transform: 'rotate(-33deg) translateY(0px)', offset: .36 },
        { transform: 'rotate(-82deg) translateY(0px)', offset: .66 },
        { transform: 'rotate(0deg) translateY(46px)', offset: .8 },
    ], duration);
    // Draw from the lip, then let the trailing edge fall all the way into the cup.
    scene.querySelector('.flight-stream')!.animate([
        { strokeDashoffset: '1' }, { strokeDashoffset: '0', offset: .17 },
        { strokeDashoffset: '0', offset: .84 }, { strokeDashoffset: '-1' },
    ], { delay: 590, duration: 590 });
    scene.querySelector('.flight-fill')!.animate([
        { transform: 'translateY(6px) scale(0)' }, { transform: 'translateY(0) scale(1)' },
    ], { delay: 680, duration: 450, fill: 'backwards' });
    scene.querySelector('.flight-ripple')!.animate([
        { transform: 'scale(.25)', opacity: 1 }, { transform: 'scale(1.4)', opacity: 0 },
    ], { delay: 710, duration: 255, iterations: 2 });
    scene.querySelector('.flight-steam')!.animate([
        { transform: 'translateY(9px)', opacity: 0 },
        { opacity: .95, offset: .4 },
        { transform: 'translateY(-20px)', opacity: 0 },
    ], { delay: 1140, duration: 500 });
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
        const forward = columns.indexOf(status) > columns.indexOf(from);
        return { id, effect: !forward ? null : status === 'DONE' ? 'serve' : 'brew', siblings,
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
        if (!before.effect) return;

        // In stacked columns the next task may be several screens away.
        const visible = target.top > 110 && target.bottom < innerHeight - 16;
        const anchor = visible ? target : before.icon;
        const inset = before.effect === 'brew' ? 36 : 14;
        const x = anchor.x + anchor.width / 2 - inset;
        const y = Math.max(150, Math.min(innerHeight - 52, anchor.y + anchor.height / 2 - 26));
        const position = translate(x - origin.x, y - origin.y);
        layer.animate([
            { transform: position, opacity: 1 },
            { transform: position, opacity: 1, offset: .9 },
            { transform: position, opacity: 0 },
        ], duration);
        const scene = layer.querySelector(`.flight-${before.effect}`)!;
        scene.animate([{ opacity: 1 }, { opacity: 1 }], duration);
        const play = before.effect === 'brew' ? brew : serve;
        const fly = visible && nearby && Math.abs(dx) > 20;
        play(scene, fly ? before.icon.x + before.icon.width / 2 - x : -Math.min(140, x - 30),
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
