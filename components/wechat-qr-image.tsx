// Keep the URL ASCII-safe when React serializes image resource hints as headers.
const qrCodeUrl = encodeURI("/images/微信图片520.png");

export function WechatQrImage({
  bankContact = false,
  className = "block h-auto w-full",
  onError,
}: {
  bankContact?: boolean;
  className?: string;
  onError?: () => void;
}) {
  return (
    <img
      src={bankContact ? "/witness/contact-code" : qrCodeUrl}
      alt={bankContact ? "Wise Invest 个人微信二维码" : "微信二维码"}
      referrerPolicy={bankContact ? "no-referrer" : undefined}
      onError={onError}
      width={662}
      height={699}
      loading="lazy"
      className={className}
    />
  );
}
