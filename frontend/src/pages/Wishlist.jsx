import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWishlist } from '../hooks/useWishlist';
import { getCardById } from '../services/api';
import { getRarityColor } from '../utils/rarity';
import Toast from '../components/Toast';
import HeroBackdropPokemon from '../components/HeroBackdropPokemon';
import EmptyState from '../components/EmptyState';
import LoadingSkeleton from '../components/LoadingSkeleton';
import { Star, Layers, Plus, X } from 'lucide-react';
import '../styles/pages.css';

export default function Wishlist() {
  const navigate = useNavigate();
  const { wishlist, loading, removeCard, moveToCollection } = useWishlist();

  const [enrichedItems, setEnrichedItems] = useState([]);
  // Start as true so we never flash an empty state before enriching begins
  const [enriching, setEnriching] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (loading) return; // Wait for the hook to finish loading first
    if (!wishlist || wishlist.length === 0) {
      setEnrichedItems([]);
      setEnriching(false);
      return;
    }
    setEnriching(true);
    Promise.allSettled(
      wishlist.map(item =>
        getCardById(item.card_id)
          .then(res => {
            const cardObj = res?.data || res;
            return { ...item, card: cardObj };
          })
          .catch(() => ({ ...item, card: null }))
      )
    ).then(results => {
      const valid = results
        .filter(r => r.status === 'fulfilled' && r.value)
        .map(r => r.value);
      setEnrichedItems(valid);
      setEnriching(false);
    });
  }, [wishlist, loading]);

  const handleMoveToCollection = async (item) => {
    try {
      await moveToCollection(item.id, item.card_id);
      showToast(`${item.card?.name || 'Card'} added to your collection! 🎉`);
    } catch {
      showToast('Failed to move card to collection', 'error');
    }
  };

  const handleRemove = async (item) => {
    const confirmed = window.confirm(
      `Remove ${item.card?.name || 'this card'} from your wishlist?`
    );
    if (!confirmed) return;
    try {
      await removeCard(item.id);
      showToast('Card removed from wishlist');
    } catch {
      showToast('Failed to remove card', 'error');
    }
  };

  return (
    <div className="wishlist-page">
      <div className="wishlist-hero-backdrop">
        <HeroBackdropPokemon page="wishlist" />
      </div>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Header */}
      <div className="wishlist-header">
        <h1 className="page-title">⭐ My Wishlist</h1>
        {enrichedItems.length > 0 && (
          <p className="wishlist-count">
            <span className="wishlist-count-badge">{enrichedItems.length}</span>
            {enrichedItems.length === 1 ? 'card on your radar' : 'cards on your radar'}
          </p>
        )}
      </div>

      {/* Cards Area: Loading Skeleton -> Empty State -> Cards Grid */}
      {(loading || enriching) ? (
        <LoadingSkeleton type="card" count={8} />
      ) : enrichedItems.length === 0 ? (
        <EmptyState
          icon={Star}
          title="Your wishlist is empty"
          message="No cards in your wishlist yet. Browse the catalog to add cards!"
          actionLabel="Browse Catalog"
          onAction={() => navigate('/catalog')}
        />
      ) : (
        <div className="wishlist-grid">
          {enrichedItems.map(item => {
            const card = item.card;
            const imgSrc = card?.image ? `${card.image}/low.webp` : null;

            return (
              <div key={item.id} className="wishlist-card">
                {/* Star badge */}
                <div className="wish-star-badge" aria-hidden="true">
                  <Star size={14} strokeWidth={1.5} />
                </div>

                {/* Card image */}
                <div
                  className="wish-item-image"
                  onClick={() => navigate('/card/' + item.card_id)}
                >
                  {imgSrc ? (
                    <img src={imgSrc} alt={card?.name || 'Card'} />
                  ) : (
                    <div className="wish-item-placeholder"><Layers size={28} strokeWidth={1.5} /></div>
                  )}
                  <div className="wish-image-shine" />
                </div>

                {/* Card info */}
                <div className="wish-item-body">
                  <div
                    className="wish-item-name"
                    onClick={() => navigate('/card/' + item.card_id)}
                  >
                    {card?.name || item.card_id}
                  </div>
                  {card?.set?.name && (
                    <div className="wish-item-set">
                      <span className="wish-set-dot" />
                      {card.set.name}
                    </div>
                  )}
                  {card?.rarity && (
                    <div
                      className="wish-item-rarity"
                      style={{ color: getRarityColor(card.rarity).color }}
                    >
                      {card.rarity}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="wishlist-actions">
                  <button
                    className="wish-btn-collect"
                    onClick={() => handleMoveToCollection(item)}
                    title="Move to Collection"
                  >
                    <Plus size={14} strokeWidth={1.5} />
                    <span>Add to collection</span>
                  </button>
                  <button
                    className="wish-btn-remove"
                    onClick={() => handleRemove(item)}
                    title="Remove from Wishlist"
                  >
                    <X size={14} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <style>{`
        .wishlist-header {
          margin-bottom: 28px;
          display: flex;
          align-items: baseline;
          gap: 16px;
          flex-wrap: wrap;
        }
        .wishlist-count {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--color-muted-gray);
          font-size: 0.85rem;
        }
        .wishlist-count-badge {
          background: rgba(255, 203, 5, 0.18);
          color: var(--color-electric-yellow);
          font-weight: 700;
          font-size: 0.8rem;
          padding: 2px 8px;
          border-radius: 20px;
          border: 1px solid rgba(255, 203, 5, 0.3);
        }
        .wishlist-grid {
          position: relative;
          z-index: 2;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }
        @media (min-width: 480px) {
          .wishlist-grid {
            grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
            gap: 16px;
          }
        }
        @media (min-width: 769px) {
          .wishlist-grid {
            grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
            gap: 20px;
          }
        }
        .wishlist-card {
          position: relative;
          min-width: 0;
          background: rgba(22, 22, 26, 0.88);
          backdrop-filter: blur(12px);
          border: 1px solid var(--hairline);
          border-radius: 14px;
          overflow: hidden;
          transition: border-color 160ms var(--ease-out);
          box-shadow: var(--shadow-sm);
        }
        .wishlist-card:hover {
          border-color: var(--hairline-strong);
        }
        .wish-star-badge {
          position: absolute;
          top: 10px;
          right: 10px;
          z-index: 2;
          font-size: 0.85rem;
          background: rgba(255, 203, 5, 0.2);
          border: 1px solid rgba(255, 203, 5, 0.4);
          border-radius: 50%;
          width: 26px;
          height: 26px;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
        }
        .wish-item-image {
          width: 100%;
          aspect-ratio: 2.5/3.5;
          background: linear-gradient(135deg, #1a1d2e 0%, #22243a 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          cursor: pointer;
          position: relative;
        }
        .wish-item-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.3s ease;
        }
        .wish-item-image:hover img {
          transform: scale(1.06);
        }
        .wish-image-shine {
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, rgba(255,255,255,0.06) 0%, transparent 50%);
          pointer-events: none;
        }
        .wish-item-placeholder {
          font-size: 3rem;
          opacity: 0.3;
        }
        .wish-item-body {
          padding: 12px 14px 8px;
        }
        .wish-item-name {
          font-weight: 700;
          font-size: 0.88rem;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          color: var(--color-white);
          cursor: pointer;
          transition: color 0.15s;
          letter-spacing: 0.01em;
        }
        .wish-item-name:hover {
          color: var(--color-electric-yellow);
        }
        .wish-item-set {
          font-size: 0.72rem;
          color: var(--color-muted-gray);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          margin-top: 4px;
          display: flex;
          align-items: center;
          gap: 5px;
        }
        .wish-set-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: rgba(255,203,5,0.5);
          flex-shrink: 0;
        }
        .wish-item-rarity {
          font-size: 0.7rem;
          font-weight: 500;
          color: var(--text-secondary);
          margin-top: 3px;
        }
        .wishlist-actions {
          display: flex;
          gap: 8px;
          padding: 0 12px 12px;
          align-items: center;
        }
        .wish-btn-collect {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 8px 10px;
          font-size: 0.75rem;
          font-weight: 500;
          border-radius: 8px;
          background: var(--pill-solid-bg);
          color: var(--pill-solid-text);
          border: 1px solid var(--hairline);
          cursor: pointer;
          transition: opacity 160ms var(--ease-out), transform 160ms var(--ease-out);
        }
        .wish-btn-collect:hover {
          opacity: 0.9;
        }
        .wish-btn-collect:active {
          transform: scale(0.98);
        }
        .wish-btn-icon {
          font-size: 1rem;
          line-height: 1;
          font-weight: 400;
        }
        .wish-btn-remove {
          width: 34px;
          height: 34px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.05);
          color: var(--color-muted-gray);
          font-size: 0.75rem;
          border: 1px solid rgba(255, 255, 255, 0.07);
          cursor: pointer;
          transition: all 0.2s ease;
          flex-shrink: 0;
        }
        .wish-btn-remove:hover {
          background: rgba(229, 57, 53, 0.18);
          color: var(--color-red);
          border-color: rgba(229, 57, 53, 0.3);
        }

        /* Mobile Wishlist Readjustment (placed after base styles so overrides apply) */
        @media (max-width: 600px) {
          .wishlist-card {
            border-radius: 14px;
          }
          .wish-star-badge {
            top: 6px;
            right: 6px;
            width: 22px;
            height: 22px;
            font-size: 0.72rem;
          }
          .wish-item-image {
            position: relative;
            z-index: 2;
            touch-action: manipulation;
          }
          .wish-item-body {
            padding: 8px 8px 6px;
          }
          .wish-item-name {
            font-size: 0.78rem;
          }
          .wish-item-set {
            font-size: 0.66rem;
          }
          .wish-item-rarity {
            font-size: 0.62rem;
          }
          .wishlist-actions {
            position: relative;
            z-index: 5;
            padding: 0 8px 9px;
            gap: 5px;
          }
          .wish-btn-collect {
            padding: 5px 6px;
            font-size: 0.58rem;
            gap: 3px;
            border-radius: 7px;
            letter-spacing: 0.02em;
            min-width: 0;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .wish-btn-icon {
            font-size: 0.8rem;
          }
          .wish-btn-remove {
            width: 26px;
            height: 26px;
            border-radius: 7px;
            font-size: 0.66rem;
          }
        }
      `}</style>
    </div>
  );
}
