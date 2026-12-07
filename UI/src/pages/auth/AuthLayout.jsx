import { FootballIcon } from '../../components/Icons.jsx';
import './Auth.css';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <div className="auth-panel">
        <div className="auth-brand">
          <span className="brand-mark">
            <FootballIcon />
          </span>
          <span>Gridiron Picks</span>
        </div>
        <div className="card auth-card">
          <div className="auth-heading">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          {children}
        </div>
        <p className="auth-footer">{footer}</p>
      </div>
    </div>
  );
}
