import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { CreateS2210InputDto } from '../dto/create-s2210.dto';
import { CreateS2220InputDto } from '../dto/create-s2220.dto';
import { CreateS2230InputDto } from '../dto/create-s2230.dto';
import { CreateS2240InputDto } from '../dto/create-s2240.dto';
import { DashboardQueryDto, EventActionDto, GroupedEventsQueryDto, ListEventsQueryDto, RectifyEventDto } from '../dto/esocial-query.dto';
import { ESocialService } from '../services/esocial.service';

@Controller('esocial')
export class ESocialController {
  constructor(private readonly service: ESocialService) {}

  @Get('companies')
  getCompanies() {
    return this.service.getCompanies();
  }

  @Post('events/s-2210')
  createS2210(@Body() body: CreateS2210InputDto) {
    return this.service.createS2210(body);
  }

  @Post('events/s-2220')
  createS2220(@Body() body: CreateS2220InputDto) {
    return this.service.createS2220(body);
  }

  @Post('events/s-2230')
  createS2230(@Body() body: CreateS2230InputDto) {
    return this.service.createS2230(body);
  }

  @Post('events/s-2240')
  createS2240(@Body() body: CreateS2240InputDto) {
    return this.service.createS2240(body);
  }

  @Get('dashboard')
  getDashboard(@Query() query: DashboardQueryDto) {
    return this.service.getDashboard(query);
  }

  @Get('events/grouped-by-company')
  getGroupedByCompany(@Query() query: GroupedEventsQueryDto) {
    return this.service.getGroupedByCompany(query);
  }

  @Get('events')
  getEvents(@Query() query: ListEventsQueryDto) {
    return this.service.getEvents(query);
  }

  @Get('events/:id')
  getEvent(@Param('id') id: string) {
    return this.service.getEventById(id);
  }

  @Get('events/:id/xml')
  getXml(@Param('id') id: string) {
    return this.service.getXml(id);
  }

  @Get('events/:id/response')
  getResponse(@Param('id') id: string) {
    return this.service.getResponse(id);
  }

  @Post('events/:id/rectify')
  rectify(@Param('id') id: string, @Body() body: RectifyEventDto) {
    return this.service.rectifyEvent(id, body.payload);
  }

  @Post('events/:id/delete')
  delete(@Param('id') id: string) {
    return this.service.deleteEvent(id);
  }

  @Post('events/:id/retry')
  retry(@Param('id') id: string) {
    return this.service.retryEvent(id);
  }

  @Post('events/:id/actions')
  executeAction(@Param('id') id: string, @Body() body: EventActionDto) {
    return this.service.executeAction(id, body.action);
  }
}
