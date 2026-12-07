import { profile } from "@/content/portfolio";

export function Hero() {
  return (
    <section className="hero wrap" aria-labelledby="hero-heading">
      <div className="hero-kicker mono">
        <span>ENGINEER. DEVELOPER. BUILDER.</span>
        <span>{profile.location}</span>
      </div>
      <div className="hero-composition">
        <div className="hero-copy">
          <p className="eyebrow mono">FROM PARTICLES TO PURPOSE</p>
          <h1 id="hero-heading">
            Saksham
            <span>
              Malik<span className="name-dot">.</span>
            </span>
          </h1>
          <p className="hero-role">
            {profile.role}
            <br />
            <span>{profile.direction}</span>
          </p>
          <div className="hero-actions">
            <a className="button" href="#work">
              View my work <span aria-hidden="true">↗</span>
            </a>
            <span className="resume-state">
              <button
                className="resume-button"
                disabled
                aria-describedby="resume-status"
              >
                Resume <span aria-hidden="true">↓</span>
              </button>
              <span id="resume-status" className="mono">
                UPDATE PENDING
              </span>
            </span>
          </div>
        </div>
        <div
          className="portrait-space"
          role="img"
          aria-label="Reserved space for the photograph-based interactive particle portrait, planned for Phase 2."
        >
          <span className="corner corner-tl" />
          <span className="corner corner-tr" />
          <span className="corner corner-bl" />
          <span className="corner corner-br" />
          <span className="portrait-index mono">
            FIG. 01 / HUMAN, THEN DIGITAL
          </span>
          <div className="portrait-type" aria-hidden="true">
            A mind
            <br />
            in the
            <br />
            <em>making.</em>
          </div>
          <span className="portrait-caption mono">
            PARTICLE PORTRAIT
            <br />
            <span>STUDY IN PROGRESS — PHASE 02</span>
          </span>
        </div>
      </div>
      <div className="hero-bottom mono">
        <span>IDEAS → SYSTEMS → IMPACT</span>
        <a href="#about">
          SCROLL TO EXPLORE <span aria-hidden="true">↓</span>
        </a>
        <span>01 / 08</span>
      </div>
    </section>
  );
}
