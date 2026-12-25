import { Link } from 'react-router';
import { useTitle } from '../context';
import { EmptyState } from '../ui/basics';

const AdminNotFound = () => {
  useTitle('Screen not found');
  return (
    <EmptyState icon="compass" title="This screen doesn’t exist" action={<Link to="/admin" className="btn btn-primary">Go to the dashboard</Link>}>
      The address may be mistyped, or the entry was deleted.
    </EmptyState>
  );
};

export default AdminNotFound;
