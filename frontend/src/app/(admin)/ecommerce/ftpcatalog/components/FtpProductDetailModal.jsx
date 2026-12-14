import { useMemo } from 'react'
import { Alert, Badge, Modal, Spinner } from 'react-bootstrap'
import { Carousel as CarouselBootstrap, CarouselItem } from 'react-bootstrap'
import { productUploadUrl } from '@/config/backend'

const imgSrc = (img) => {
  if (!img) return null
  if (img.kind === 'local') return productUploadUrl(img.filename)
  return img.url || null
}

export default function FtpProductDetailModal({
  show,
  onHide,
  loading,
  error,
  payload,
}) {
  const merged = payload?.merged || null
  const ftp = payload?.ftp || null
  const icecat = payload?.icecat || null

  const images = useMemo(() => {
    const list = Array.isArray(merged?.images) ? merged.images : []
    const normalized = list
      .map((img) => ({ ...img, _src: imgSrc(img) }))
      .filter((img) => Boolean(img._src))

    // Put main first
    normalized.sort((a, b) => (b.isMain ? 1 : 0) - (a.isMain ? 1 : 0))
    return normalized
  }, [merged?.images])

  return (
    <Modal show={show} onHide={onHide} size="lg" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title>
          FTP + Icecat Detail{' '}
          {payload?.source && <Badge bg="secondary" className="ms-2">{payload.source}</Badge>}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}

        {loading ? (
          <div className="py-4 text-center text-muted">
            <Spinner className="me-2" />
            Loading details…
          </div>
        ) : (
          <>
            {icecat?.found === false && (
              <Alert variant="warning">
                Icecat data not found for this SKU/Brand.
                {icecat?.tried?.brand && icecat?.tried?.productCode && (
                  <>
                    {' '}
                    Tried <strong>{icecat.tried.brand}</strong> + <strong>{icecat.tried.productCode}</strong>.
                  </>
                )}
              </Alert>
            )}
            <div className="d-flex flex-wrap gap-2 mb-3">
              <Badge bg="light" text="dark">Brand: {merged?.brand || ftp?.vendor_name || '—'}</Badge>
              <Badge bg="light" text="dark">SKU: {merged?.sku || ftp?.mfr_sku || '—'}</Badge>
              <Badge bg="light" text="dark">UPC: {merged?.upc || ftp?.upc || icecat?.upc || '—'}</Badge>
              <Badge bg="light" text="dark">Category: {merged?.category?.title || '—'}</Badge>
              <Badge bg="light" text="dark">SubCategory: {merged?.subCategory?.title || '—'}</Badge>
              {ftp?.distributor && <Badge bg="light" text="dark">Distributor: {ftp.distributor}</Badge>}
            </div>

            <h5 className="mb-2">{merged?.title || icecat?.title || '—'}</h5>

            {images.length > 0 ? (
              <div className="mb-3">
                <CarouselBootstrap indicators={images.length > 1}>
                  {images.map((img, idx) => (
                    <CarouselItem key={`${img._src}-${idx}`}>
                      <img
                        src={img._src}
                        className="d-block w-100"
                        alt={`img-${idx}`}
                        style={{ maxHeight: 360, objectFit: 'contain' }}
                      />
                    </CarouselItem>
                  ))}
                </CarouselBootstrap>
              </div>
            ) : (
              <div className="mb-3 text-muted">No images found for this SKU/brand.</div>
            )}

            <div className="mb-3">
              <div className="fw-semibold mb-1">Short description</div>
              <div className="text-muted" style={{ whiteSpace: 'pre-wrap' }}>
                {merged?.shortDesc || '—'}
              </div>
            </div>

            <div className="mb-3">
              <div className="fw-semibold mb-1">Long description</div>
              <div className="text-muted" style={{ whiteSpace: 'pre-wrap' }}>
                {merged?.longDesc || merged?.description || '—'}
              </div>
            </div>

            <div className="mb-2">
              <div className="fw-semibold mb-1">Raw FTP fields</div>
              <div className="text-muted small">
                <div><strong>internal_sku:</strong> {ftp?.internal_sku || '—'}</div>
                <div><strong>mfr_sku:</strong> {ftp?.mfr_sku || '—'}</div>
                <div><strong>vendor_name:</strong> {ftp?.vendor_name || '—'}</div>
                <div><strong>msrp:</strong> {ftp?.msrp ?? '—'}</div>
                <div><strong>cogs:</strong> {ftp?.cogs ?? '—'}</div>
                <div><strong>weight:</strong> {ftp?.weight ?? '—'}</div>
                <div><strong>stock:</strong> {ftp?.stock ?? '—'}</div>
                <div><strong>table_name:</strong> {ftp?.table_name || '—'}</div>
                <div><strong>created_at:</strong> {ftp?.created_at || '—'}</div>
                <div><strong>updated_at:</strong> {ftp?.updated_at || '—'}</div>
              </div>
            </div>
          </>
        )}
      </Modal.Body>
    </Modal>
  )
}

