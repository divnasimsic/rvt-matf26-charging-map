from boto3.dynamodb.conditions import Key
from functions.db import table
from functions.responses import json_response
from functions.towns import normalize_town
from functions.city_resolver import enrich_chargers_with_city
from functions.cities_summary import build_cities_list

def _load_all_cities_summary():
    items = []
    scan_kwargs = {
        "ProjectionExpression": "town, townRaw, latitude, longitude",
    }
    while True:
        response = table.scan(**scan_kwargs) # type: ignore[arg-type]
        items.extend(response.get("Items", []))
        last_key = response.get("LastEvaluatedKey")
        if not last_key:
            break
        scan_kwargs["ExclusiveStartKey"] = last_key # type: ignore[arg-type]

    enriched_all = enrich_chargers_with_city(items)
    return build_cities_list(enriched_all)

def handler(event, context):
    town = normalize_town(
        (event.get("queryStringParameters") or {}).get("town")
    )

    if not town:
        return json_response(
            400,
            {"error": "Add ?town=<town name> to address the request."}
        )

    result = table.query(
        IndexName="TownIndex",
        KeyConditionExpression=Key("town").eq(town),
    )

    print(
        f"Town: {town!r}, "
        f"Count: {result['Count']}, "
        f"ScannedCount: {result['ScannedCount']}"
    )

    chargers = enrich_chargers_with_city(result["Items"])
    cities = _load_all_cities_summary()

    return json_response(
        200,
        {
            "chargers": chargers,
            "count": result["Count"],
            "scanned": result["ScannedCount"],
            "cities": cities,
        }
    )

