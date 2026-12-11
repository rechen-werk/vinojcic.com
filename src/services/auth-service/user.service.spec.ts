import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { environment } from '../../environments/environment';

import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting(), provideTranslateService()] });
    service = TestBed.inject(UserService);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${environment.API_BASE_URL}/auth/user`).flush(null);
    http.expectOne(`${environment.API_BASE_URL}/auth/image`).flush(new Blob());
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
