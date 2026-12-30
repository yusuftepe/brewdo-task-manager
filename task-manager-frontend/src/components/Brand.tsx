import logo from '../assets/brewdo.webp';

export default function Brand() {
    return <div className="brand">
        <img src={logo} alt="" width="40" height="40" />
        <span>Brew<span>do</span></span>
    </div>;
}
