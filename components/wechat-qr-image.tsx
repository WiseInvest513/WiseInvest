// Keep the URL ASCII-safe when React serializes image resource hints as headers.
const qrCodeUrl = encodeURI("/images/微信图片520.png");

export function WechatQrImage() {
  return (
    <img
      src={qrCodeUrl}
      alt="微信二维码"
      width={662}
      height={699}
      loading="lazy"
      className="block h-auto w-full"
    />
  );
}
