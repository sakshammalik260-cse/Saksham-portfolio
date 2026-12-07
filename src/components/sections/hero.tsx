import { ParticlePortrait } from "@/components/particles/particle-portrait";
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
        <ParticlePortrait />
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
