import useDeferredImage from "./use-deferred-image.hook";

function DeferredImage({
  src,
  alt = "",
  className = "",
  placeholderClassName = "bg-gray-200",
  rootMargin,
  priority = false,
}) {
  const {
    containerRef,
    imageRef,
    imageSrc,
    handleLoad,
    handleError,
    showPlaceholder,
  } = useDeferredImage({ src, rootMargin, priority });

  return (
    <div ref={containerRef} className={`relative h-full w-full min-h-0 overflow-hidden ${className}`}>
      {showPlaceholder ? (
        <div className={`absolute inset-0 ${placeholderClassName}`} aria-hidden />
      ) : null}
      {imageSrc ? (
        <img
          ref={imageRef}
          src={imageSrc}
          alt={alt}
          decoding="async"
          loading="eager"
          fetchPriority={priority ? "high" : "low"}
          onLoad={handleLoad}
          onError={handleError}
          className="absolute inset-0 h-full w-full max-h-full object-cover"
        />
      ) : null}
    </div>
  );
}

export default DeferredImage;
