import { describeSuspension } from '../suspensions.js'
import './SuspensionNotice.css'

// the red box telling a suspended user they can't take part, e.g. on a community page
// or at the top of every page for a platform-wide suspension
// className: an extra class for where it sits (App gives the top-of-page one 'platform-notice')
export default function SuspensionNotice({ suspension, className }) {
  let boxClass = 'suspension-notice'
  if (className) {
    boxClass = 'suspension-notice ' + className
  }

  let detail = 'You can still read, but you can\'t post, comment, vote or join here.'
  if (suspension.scope === 'platform') {
    detail = 'You can still read, but you can\'t post, comment, vote, join communities, create communities or send messages.'
  }

  return (
    <div className={boxClass}>
      <strong>{describeSuspension(suspension)}.</strong>
      <span>{detail}</span>
    </div>
  )
}
