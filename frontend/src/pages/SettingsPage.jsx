import { ChevronRight, ShieldBan, UserRound } from 'lucide-react'
import { Link } from 'react-router'
import { usesSyntheticData } from '../api/events.js'
import { DetectionRuleSettings } from '../components/dashboard/DetectionRuleSettings.jsx'
import { administratorPage, signInBlocksPage } from '../layouts/dashboardNavigation.js'

export default function SettingsPage() {
  return (
    <div className="dash-settings">
      <Link to={administratorPage.path} className="dash-panel dash-settings-profile">
        <span className="dash-event-icon"><UserRound size={19} aria-hidden="true" /></span>
        <span><span className="dash-section-title">Administrator profile</span><span className="dash-section-description">Edit your display name and email address.</span></span>
        <ChevronRight size={18} aria-hidden="true" />
      </Link>
      <Link to={signInBlocksPage.path} className="dash-panel dash-settings-profile">
        <span className="dash-event-icon"><ShieldBan size={19} aria-hidden="true" /></span>
        <span><span className="dash-section-title">Sign-in blocks</span><span className="dash-section-description">Block or unblock a username or IP address.</span></span>
        <ChevronRight size={18} aria-hidden="true" />
      </Link>
      <DetectionRuleSettings />
      <section className="dash-panel" aria-labelledby="system-heading">
        <div className="dash-panel-header"><h2 id="system-heading" className="dash-section-title">System information</h2></div>
        <dl className="dash-settings-list">
          <div><dt>Application</dt><dd>Login Monitor</dd></div>
          <div><dt>Project</dt><dd>CET322 Cybersecurity</dd></div>
          <div><dt>Institution</dt><dd>Elsewedy University of Technology</dd></div>
          <div><dt>Monitored systems</dt><dd>Learning Management System (LMS)<br />Student Information System (SIS)</dd></div>
          <div><dt>Data source</dt><dd>{usesSyntheticData ? 'Synthetic data' : 'Flask API'}</dd></div>
          <div><dt>Authentication</dt><dd>Development bypass</dd></div>
        </dl>
      </section>
    </div>
  )
}
