import { useMemo } from 'react'
import { Button, Spinner } from 'react-bootstrap'
import ReactTable from '@/components/Table'
import { productUploadUrl } from '@/config/backend'

const keyOf = (row) => `${row.vendor_name || ''}|${row.mfr_sku || row.internal_sku || ''}`

export default function FtpCatalogTable({
  rows,
  enrichingKeys,
  onEnrichRow,
  onViewRow,
}) {
  const columns = useMemo(
    () => [
      {
        header: 'Image',
        cell: ({ row: { original } }) => {
          const merged = original._merged
          const imgUrl = merged?.mainImageUrl
          const dbFilename = merged?.mainImage

          if (imgUrl) {
            return (
              <img
                src={imgUrl}
                alt={original.mfr_sku}
                className="img-fluid avatar-sm"
                style={{ objectFit: 'contain' }}
              />
            )
          }

          if (dbFilename) {
            return (
              <img
                src={productUploadUrl(dbFilename)}
                alt={original.mfr_sku}
                className="img-fluid avatar-sm"
                style={{ objectFit: 'contain' }}
              />
            )
          }

          return (
            <div
              className="avatar-sm bg-light rounded d-flex align-items-center justify-content-center text-muted"
              style={{ minWidth: 40, minHeight: 40 }}
            >
              <span className="small">No image</span>
            </div>
          )
        },
      },
      {
        header: 'Brand',
        accessorKey: 'vendor_name',
      },
      {
        header: 'SKU',
        accessorKey: 'mfr_sku',
      },
      {
        header: 'Category',
        cell: ({ row: { original } }) => {
          const title =
            original._merged?.category?.title ||
            original.category ||
            '—'
          return <span className="text-muted">{title}</span>
        },
      },
      {
        header: 'SubCategory',
        cell: ({ row: { original } }) => {
          const title =
            original._merged?.subCategory?.title ||
            original.sub_category ||
            '—'
          return <span className="text-muted">{title}</span>
        },
      },
      {
        header: 'Distributor',
        accessorKey: 'distributor',
      },
      {
        header: 'Description',
        cell: ({ row: { original } }) => {
          const desc =
            original._merged?.description ||
            original.description ||
            '—'
          return (
            <div style={{ maxWidth: 520, whiteSpace: 'normal' }}>
              {desc}
            </div>
          )
        },
      },
      {
        header: 'Action',
        cell: ({ row: { original } }) => {
          const k = keyOf(original)
          const isBusy = enrichingKeys.has(k)
          return (
            <div className="d-flex gap-2">
              <Button
                variant="outline-primary"
                size="sm"
                onClick={() => onEnrichRow(original)}
                disabled={isBusy}
              >
                {isBusy ? (
                  <>
                    <Spinner size="sm" className="me-1" />
                    Loading…
                  </>
                ) : (
                  'Load Icecat'
                )}
              </Button>
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => onViewRow(original)}
                disabled={isBusy}
              >
                View
              </Button>
            </div>
          )
        },
      },
    ],
    [enrichingKeys, onEnrichRow, onViewRow]
  )

  return <ReactTable columns={columns} data={rows} pageSize={rows.length} showPagination={false} />
}

