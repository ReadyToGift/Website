#!/bin/bash
docker run -it --network host fosrl/pangolin-cli up site --id $PANGOLIN_ID --secret $PANGOLIN_SECRET --endpoint $PANGOLIN_ENDPOINT