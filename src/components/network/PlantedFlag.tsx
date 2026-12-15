/** Flag on a pole, planted in the open place's pin. Without a flag image it is a plain pennant. */
export default function PlantedFlag({ flag }: { flag?: string }) {
  return (
    <span className="yn-flag" aria-hidden="true">
      <span className="yn-flag-cloth">{flag && <img src={flag} alt="" />}</span>
    </span>
  );
}
