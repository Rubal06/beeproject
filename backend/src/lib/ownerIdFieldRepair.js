async function repairMisnamedOwnerIdFields(connection) {
  if (!connection || typeof connection.collection !== "function") {
    return { renamed: 0, leftoverRemoved: 0 };
  }

  const collection = connection.collection("restaurants");
  if (!collection || typeof collection.updateMany !== "function") {
    return { renamed: 0, leftoverRemoved: 0 };
  }

  const renamedResult = await collection.updateMany(
    { ownerid: { $exists: true }, ownerId: { $exists: false } },
    { $rename: { ownerid: "ownerId" } }
  );
  const leftoverResult = await collection.updateMany(
    { ownerid: { $exists: true } },
    { $unset: { ownerid: "" } }
  );

  return {
    renamed: Number(renamedResult && renamedResult.modifiedCount) || 0,
    leftoverRemoved: Number(leftoverResult && leftoverResult.modifiedCount) || 0
  };
}

function describeOwnerIdFieldRepair(result) {
  const renamed = result && Number(result.renamed) || 0;
  if (renamed <= 0) return null;
  return `Normalized restaurant ownerId field name on ${renamed} document(s).`;
}

module.exports = {
  repairMisnamedOwnerIdFields,
  describeOwnerIdFieldRepair
};
