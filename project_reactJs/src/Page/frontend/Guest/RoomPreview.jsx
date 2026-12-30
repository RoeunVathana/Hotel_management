import { useRef, useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext";

const RoomPreview = ({ image, alt, name, className = "" }) => {
  const { t } = useLanguage();
  const [rotation, setRotation] = useState(0);
  const [tilt, setTilt] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef(null);

  const handlePointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { x: event.clientX, rotation };
    setDragging(true);
  };

  const handlePointerMove = (event) => {
    if (!dragStart.current) return;
    const delta = event.clientX - dragStart.current.x;
    setRotation(dragStart.current.rotation + delta * 0.55);
    setTilt(Math.max(-4, Math.min(4, (event.clientY - 150) * 0.025)));
  };

  const stopDragging = () => {
    dragStart.current = null;
    setDragging(false);
    setTilt(0);
  };

  const rotate = (amount) => setRotation((current) => current + amount);

  return (
    <div
      className={`room-360-preview ${className}${dragging ? " is-dragging" : ""}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onPointerLeave={stopDragging}
      role="group"
      aria-label={`${name || t("Room")} ${t("360° preview")}`}
    >
      <div className="room-360-stage" style={{ transform: `rotateY(${rotation}deg) rotateX(${tilt}deg)` }}>
        <div className="room-360-photo">
          <img src={image} alt={alt || name || t("Room")} draggable="false" />
        </div>
        <div className="room-360-depth" aria-hidden="true" />
      </div>
      <div className="room-360-shade" aria-hidden="true" />
      <div className="room-360-label">
        <span>360°</span>
        <small>{t("Drag to explore")}</small>
      </div>
      <div className="room-360-controls" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}>
        <button type="button" onClick={() => rotate(-90)} aria-label={t("Rotate room left")} title={t("Rotate room left")}><span className="room-360-control-label">−90°</span><span className="room-360-control-icon" aria-hidden="true">↺</span></button>
        <button type="button" onClick={() => { setRotation(0); setTilt(0); }} aria-label={t("Reset view")} title={t("Reset view")}><span className="room-360-control-label">{t("Reset")}</span><span className="room-360-control-icon" aria-hidden="true">↻</span></button>
        <button type="button" onClick={() => rotate(90)} aria-label={t("Rotate room right")} title={t("Rotate room right")}><span className="room-360-control-label">+90°</span><span className="room-360-control-icon" aria-hidden="true">↻</span></button>
      </div>
    </div>
  );
};

export default RoomPreview;
