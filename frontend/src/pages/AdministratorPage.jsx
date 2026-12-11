import { useOutletContext, useSearchParams } from 'react-router'
import { AdminProfile } from '../components/dashboard/AdminProfile.jsx'

export default function AdministratorPage() {
  const { adminProfile, saveAdminProfile } = useOutletContext()
  const [params, setParams] = useSearchParams()

  return (
    <AdminProfile
      profile={adminProfile}
      editing={params.get('edit') === 'profile'}
      setEditing={(editing) => setParams(editing ? { edit: 'profile' } : {}, { replace: true })}
      onSave={saveAdminProfile}
    />
  )
}
