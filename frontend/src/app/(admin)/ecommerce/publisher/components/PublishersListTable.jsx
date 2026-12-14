import { safeWebHref } from "@/utils/safeWebHref";
import { Link } from 'react-router-dom';
import ReactTable from '@/components/Table';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { deletePublisher } from '@/http/Publisher';
import toast from 'react-hot-toast';
import { Badge } from 'react-bootstrap';

const PublishersListTable = ({ publishers, loading, onDelete }) => {
  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete the publisher "${name}"?`)) {
      try {
        await deletePublisher(id);
        toast.success('Publisher deleted successfully');
        if (onDelete) onDelete();
      } catch (error) {
        console.error('Error deleting publisher:', error);
        toast.error(error.response?.data?.error || 'Failed to delete publisher');
      }
    }
  };

  const handleEdit = (id) => {
    window.location.href = `/ecommerce/publishers/create?edit=${id}`;
  };

  const columns = [
    {
      header: 'Publisher Name',
      cell: ({ row: { original: { id, name, logo, isActive, count } } }) => (
        <div className="d-flex align-items-center">
          {logo && (
            <div className="flex-shrink-0 me-3">
              <img
                src={logo}
                alt={name}
                style={{
                  width: '40px',
                  height: '40px',
                  objectFit: 'contain',
                  borderRadius: '4px',
                }}
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
          )}
          <div className="flex-grow-1">
            <h5 className="mt-0 mb-1">
              <Link
                to={`/ecommerce/publishers/${id}`}
                className="text-reset"
                style={{ cursor: 'pointer' }}
              >
                {name}
              </Link>
            </h5>
            <Badge bg={isActive ? 'success' : 'secondary'} className="me-2">
              {isActive ? 'Active' : 'Inactive'}
            </Badge>
            <Badge bg="info">
              {count || 0} {count === 1 ? 'agent' : 'agents'}
            </Badge>
          </div>
        </div>
      ),
    },
    {
      header: 'Description',
      cell: ({ row: { original: { description } } }) => (
        <div className="text-truncate" style={{ maxWidth: '300px' }}>
          {description || '-'}
        </div>
      ),
    },
    {
      header: 'Website',
      cell: ({ row: { original: { website } } }) => (
        website ? (
          <a href={safeWebHref(website)} target="_blank" rel="noopener noreferrer" className="text-primary">
            {website}
          </a>
        ) : (
          '-'
        )
      ),
    },
    {
      header: 'Action',
      cell: ({ row: { original: { id, name } } }) => (
        <>
          <button
            type="button"
            className="btn btn-sm btn-soft-secondary me-1"
            onClick={() => handleEdit(id)}
            title="Edit"
          >
            <IconifyIcon icon="bx:edit" className="fs-18" />
          </button>
          <button
            type="button"
            className="btn btn-sm btn-soft-danger"
            onClick={() => handleDelete(id, name)}
            title="Delete"
          >
            <IconifyIcon icon="bx:trash" className="fs-18" />
          </button>
        </>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="text-center p-4">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return <ReactTable columns={columns} data={publishers} />;
};

export default PublishersListTable;

